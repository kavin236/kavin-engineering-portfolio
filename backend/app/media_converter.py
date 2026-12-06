"""Safe image and PDF-to-JPG conversion utilities using Pillow and pypdfium2."""

from __future__ import annotations

import io
import ipaddress
import socket
from urllib.parse import urlparse

import pypdfium2 as pdfium
from PIL import Image, ImageOps

MAX_WIDTH_PX = 2000


def detect_supported_format(data: bytes) -> str | None:
    if b"%PDF-" in data[:1024]:
        return "pdf"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if data.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    if data.startswith((b"GIF87a", b"GIF89a")):
        return "gif"
    if data.startswith(b"BM"):
        return "bmp"
    return None


def convert_certificate_to_jpg(data: bytes) -> bytes:
    """
    Validate magic bytes of an image or PDF and convert/normalize into a clean JPEG image.
    Rejects SVG/HTML/unknown formats to prevent XSS or malformed file uploads.
    """
    fmt = detect_supported_format(data)
    if not fmt:
        raise ValueError(
            "Unsupported certificate format. Upload PNG, JPG, WEBP, GIF, BMP, or PDF."
        )

    if fmt == "pdf":
        pdf = pdfium.PdfDocument(data)
        try:
            if len(pdf) == 0:
                raise ValueError("Uploaded PDF contains no pages.")
            page = pdf[0]
            bitmap = page.render(scale=2.2)
            pil_img = bitmap.to_pil()
        finally:
            pdf.close()
    else:
        pil_img = Image.open(io.BytesIO(data))
        pil_img = ImageOps.exif_transpose(pil_img)

    # Composite transparent PNG/WEBP onto crisp white background before JPEG encoding
    if pil_img.mode in ("RGBA", "LA", "P"):
        rgba = pil_img.convert("RGBA")
        bg = Image.new("RGB", rgba.size, (255, 255, 255))
        bg.paste(rgba, mask=rgba.split()[3])
        rgb_img = bg
    else:
        rgb_img = pil_img.convert("RGB")

    if rgb_img.width > MAX_WIDTH_PX:
        ratio = MAX_WIDTH_PX / float(rgb_img.width)
        new_height = max(1, int(rgb_img.height * ratio))
        rgb_img = rgb_img.resize((MAX_WIDTH_PX, new_height), Image.Resampling.LANCZOS)

    out = io.BytesIO()
    rgb_img.save(out, format="JPEG", quality=90, optimize=True)
    return out.getvalue()


def is_safe_external_https_url(url: str) -> bool:
    """Block SSRF against loopback, private, link-local, or non-HTTPS URLs."""
    try:
        parsed = urlparse(url.strip())
        if parsed.scheme.lower() != "https" or not parsed.hostname:
            return False
        host = parsed.hostname.lower()
        if host in {"localhost", "127.0.0.1", "::1", "0.0.0.0"}:
            return False
        try:
            ip = ipaddress.ip_address(host)
            if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast:
                return False
        except ValueError:
            # Resolve hostname to ensure it doesn't map to internal IP space
            try:
                resolved = socket.getaddrinfo(host, None)
                for item in resolved:
                    ip_str = item[4][0]
                    ip_obj = ipaddress.ip_address(ip_str)
                    if ip_obj.is_private or ip_obj.is_loopback or ip_obj.is_link_local or ip_obj.is_reserved:
                        return False
            except socket.gaierror:
                return False
        return True
    except Exception:
        return False
