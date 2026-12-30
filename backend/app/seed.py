"""Idempotent database seeding with authentic, non-fabricated portfolio content."""

from __future__ import annotations

import json
from pathlib import Path

from .config import get_settings
from .database import get_db
from .security import utc_now_iso

DEFAULT_HIGHLIGHTS = [
    "B.E. Electronics & Communication Engineering (First Year) at KPR Institute of Engineering and Technology",
    "Second Prize (Runner) winner at Fusion 2026 – 24-Hour Hardware Hackathon (KPRIET & IIC) with CAP Smart Hostel Attendance",
    "Hands-on foundation through Maker Space Lab electrical and electronic builds",
    "Exploring C, C++, Python/Flask, OpenCV, MATLAB, and modern web technologies (HTML, CSS, JavaScript)",
    "Active participant in hackathons including Fusion 2026, Smart India Hackathon (SIH), and KIT International Hackathon 5.0",
    "Continuous skill growth through verified technical and safety certifications",
]

DEFAULT_PROJECTS = [
    {
        "slug": "staircase-lamp",
        "title": "Staircase Lamp",
        "category": "Maker Space Lab",
        "badge": "Hardware Build",
        "summary": "Two-way switching lighting circuit engineered in the Maker Space Lab to control a single lamp independently from two separate switch points.",
        "working_principle": (
            "Uses two Single-Pole Double-Throw (SPDT) two-way switches interconnected via two traveler wires. "
            "The phase supply connects to the common (COM) terminal of Switch 1, while the lamp load connects to the "
            "common terminal of Switch 2 and returns to neutral. Whenever both switches rest on matching traveler paths "
            "(either both UP or both DOWN), the circuit closes and illuminates the lamp; toggling either switch breaks or "
            "re-establishes continuity, enabling independent control from either end of a stairwell."
        ),
        "applications": [
            "Multi-floor residential and institutional staircases",
            "Long hallways and dual-entry corridors",
            "Large rooms and workshops with two access doors",
            "Energy-conscious manual lighting control without microcontroller overhead",
        ],
        "technologies": ["SPDT Two-Way Switches", "AC Lighting Circuit", "Continuity Testing", "Safe Wiring"],
        "context_note": "Maker Space Lab – Practical Electrical Wiring & Switching Module",
        "image_url": "/images/staircase-lamp.jpg",
        "repo_url": "",
        "demo_url": "",
        "is_concept": 0,
        "display_order": 1,
    },
    {
        "slug": "ceiling-fan-demonstration-model",
        "title": "Ceiling Fan Demonstration Model",
        "category": "Maker Space Lab",
        "badge": "Electromechanical Lab",
        "summary": "Exposed electrical demonstration model illustrating single-phase AC induction motor construction, phase-splitting capacitor action, and rotor torque generation.",
        "working_principle": (
            "A single-phase AC supply cannot produce a rotating magnetic field on its own. This demonstration model uses "
            "two stator windings—a main (running) winding and an auxiliary (starting) winding—positioned 90 degrees electrically apart. "
            "A capacitor connected in series with the auxiliary winding introduces a phase shift between the currents in the two coils. "
            "This phase displacement generates a rotating magnetic field in the stator air gap, inducing eddy currents in the squirrel-cage "
            "rotor and producing continuous electromagnetic torque to drive the fan blades."
        ),
        "applications": [
            "Domestic and commercial air circulation systems",
            "Single-phase induction motor education and electrical lab training",
            "Understanding capacitor-run motor efficiency and speed regulation",
            "Fault diagnosis of open windings and degraded run capacitors",
        ],
        "technologies": ["Single-Phase Induction Motor", "Run Capacitor", "Stator & Rotor Assembly", "AC Terminals"],
        "context_note": "Maker Space Lab – Electrical Machines & Domestic Appliances Study",
        "image_url": "/images/ceiling-fan-model.jpg",
        "repo_url": "",
        "demo_url": "",
        "is_concept": 0,
        "display_order": 2,
    },
    {
        "slug": "analog-oscilloscope",
        "title": "Analog Oscilloscope",
        "category": "Maker Space Lab",
        "badge": "Test & Instrumentation",
        "summary": "Hands-on study and circuit diagnostic practice using an analog cathode-ray oscilloscope (CRO) for real-time time-domain waveform visualization.",
        "working_principle": (
            "An analog oscilloscope plots instantaneous voltage (vertical Y-axis) against time (horizontal X-axis) using a focused "
            "electron beam inside a Cathode-Ray Tube (CRT). The input signal passes through an attenuator and vertical amplifier to drive "
            "the vertical deflection plates, while an internal sawtooth sweep generator drives the horizontal deflection plates at a calibrated "
            "timebase. Trigger synchronization locks each sweep to a consistent voltage threshold and slope, stabilizing periodic signals on the calibrated graticule."
        ),
        "applications": [
            "Measuring peak-to-peak voltage, RMS estimates, period, and frequency",
            "Inspecting sine, square, and triangular waveforms from function generators",
            "Checking power-supply DC ripple, switching noise, and signal distortion",
            "Comparing phase relationships across dual-channel RC and amplifier circuits",
        ],
        "technologies": ["CRO Instrumentation", "Timebase & Triggering", "1x/10x Probes", "Waveform Measurement"],
        "context_note": "Maker Space Lab – Electronic Test & Measurement Fundamentals",
        "image_url": "/images/analog-oscilloscope.jpg",
        "repo_url": "",
        "demo_url": "",
        "is_concept": 0,
        "display_order": 3,
    },
    {
        "slug": "cap-smart-hostel-attendance",
        "title": "CAP – Smart Hostel Attendance Management System",
        "category": "Hackathon Projects",
        "badge": "Fusion 2026 · 2nd Prize (Runner)",
        "summary": (
            "Second Prize (Runner) winning prototype at Fusion 2026 (24-Hour Hardware Hackathon, 04–05 Dec 2026, KPRIET) "
            "— real-time facial-recognition hostel attendance system built with Python/Flask, OpenCV (YuNet + SFace), "
            "SQLite, and an ESP32-WROOM-32 LED/buzzer hardware unit."
        ),
        "working_principle": (
            "Built in 24 hours by Team The Outlaws (Kavien V R, Bharathkumar D, Praveen K, Kavin M, and Sabari Murugesh S) "
            "under the Smart Campus and Buildings theme at Fusion 2026 (KPRIET & IIC). A camera captures frames at the "
            "hostel entry point and posts them to a Python/Flask backend running OpenCV YuNet face detection and SFace 128-D "
            "cosine-similarity matching against SQLite student embeddings via SQLAlchemy. Recognized students log timestamped "
            "attendance and update the /api/state endpoint; an ESP32-WROOM-32 microcontroller polls /api/state over Wi-Fi "
            "to illuminate a green LED (GPIO 25) and sound a buzzer beep (GPIO 27) on match, or a red LED (GPIO 26) for "
            "unknown visitors, while the live web dashboard displays attendance logs and CSV exports."
        ),
        "applications": [
            "Automated hostel entry-point attendance logging without manual paper registers or proxy check-ins",
            "Instant physical verification at entry gates via ESP32-WROOM-32 LED indicators and active buzzer",
            "Centralized SQLite attendance tracking, live monitoring dashboard, and CSV reporting for wardens",
            "Controlled-access campus laboratories, residential blocks, and event check-in desks",
        ],
        "technologies": [
            "Python & Flask",
            "OpenCV (YuNet + SFace)",
            "SQLite & SQLAlchemy",
            "ESP32-WROOM-32 (Wi-Fi)",
            "HTML / CSS / JavaScript",
        ],
        "context_note": "Fusion 2026 – 24-Hour Hardware Hackathon (04–05 Dec 2026, KPRIET) · Second Prize (Runner) · Team The Outlaws",
        "image_url": "/images/cap-hostel-attendance.png",
        "repo_url": "https://github.com/kavin236/cap-hostel-attendance",
        "demo_url": "https://cap-hostel-attendance-production.up.railway.app",
        "is_concept": 0,
        "display_order": 4,
    },
    {
        "slug": "cropguard-ai",
        "title": "CropGuard AI",
        "category": "Hackathon Projects",
        "badge": "Smart India Hackathon (SIH)",
        "summary": "Intelligent agriculture platform built with Team Neural Nexus for Smart India Hackathon (SIH PS 26131) — early detection and management of crop diseases and pest infestations with five-language accessibility.",
        "working_principle": (
            "Built for Smart India Hackathon (SIH PS 26131) by Team Neural Nexus, combining field-level leaf image screening "
            "with AI-assisted crop disease and pest diagnostics, five-language accessibility (English, Tamil, Malayalam, Telugu, "
            "and Hindi), and downloadable PDF advisory reports."
        ),
        "applications": [
            "Early visual detection and management of crop diseases and pest infestations",
            "Multilingual AI-assisted agricultural advisory for farmers across five languages",
            "Downloadable localized PDF crop health reports and preventive recommendations",
        ],
        "technologies": ["AI Crop Diagnostics", "Multilingual Web App", "Smart Farming", "PDF Reporting"],
        "context_note": "Smart India Hackathon (SIH PS 26131) – Team Neural Nexus",
        "image_url": "/images/cropguard-ai.jpg",
        "repo_url": "https://github.com/kavin236/cropguard-ai",
        "demo_url": "https://cropguard-ai-ngae.onrender.com",
        "is_concept": 0,
        "display_order": 5,
    },
    {
        "slug": "forestguard-ai",
        "title": "ForestGuard AI",
        "category": "Hackathon Projects",
        "badge": "KIT Hackathon 5.0",
        "summary": "AI-powered forest monitoring, wildfire early-warning, resilient communication, and biodiversity intelligence concept built for environmental protection.",
        "working_principle": (
            "Architectural concept integrating multi-zone environmental telemetry (temperature spikes, smoke/gas signatures, humidity shifts) "
            "with intelligent risk classification to support early wildfire detection. Includes a resilient communication concept designed "
            "for remote forest corridors where cellular connectivity is sparse, alongside biodiversity monitoring dashboards to help forest "
            "teams track ecological anomalies and coordinate rapid response."
        ),
        "applications": [
            "Early wildfire risk detection and perimeter alerting concepts",
            "Continuous forest microclimate and environmental monitoring",
            "Biodiversity awareness and habitat protection intelligence",
            "Resilient telemetry routing across low-connectivity forest terrain",
        ],
        "technologies": ["Environmental Telemetry", "Wildfire Early Warning", "Resilient Comms", "HTML/Web Prototype"],
        "context_note": "KIT International Hackathon 5.0 – Concept & Web Prototype",
        "image_url": "/images/forestguard-ai.jpg",
        "repo_url": "https://github.com/kavin236/forest-guard-ai",
        "demo_url": "https://kavin236.github.io/forest-guard-ai/",
        "is_concept": 1,
        "display_order": 6,
    },
    {
        "slug": "smart-tv-seminar",
        "title": "Smart TV Seminar",
        "category": "Academic Work",
        "badge": "Academic Technical Seminar",
        "summary": "Academic technical seminar examining modern Smart TV system architecture, embedded hardware, network connectivity, operating systems, and consumer applications.",
        "working_principle": (
            "Presents the end-to-end engineering stack of modern Smart TVs rather than a built product: an embedded System-on-Chip (SoC) "
            "combining multi-core ARM CPUs, GPUs, and hardware video decoders (H.264/HEVC/AV1), interfaced with DRAM/eMMC memory, RF/tuner "
            "demodulators, Timing Controller (T-CON) display drivers for LCD/OLED panels, and audio DSP pipelines. Examines OS abstraction layers "
            "(Google TV / Android TV, webOS, Tizen) and wireless/wired protocols (Wi-Fi, Ethernet, Bluetooth, HDMI-CEC, eARC) powering streaming and casting."
        ),
        "applications": [
            "Understanding embedded multimedia SoC and display interface architecture",
            "Comparing Smart TV operating systems and application sandboxing models",
            "Analyzing OTT media delivery, adaptive bitrate streaming, and wireless casting",
            "Integrating Smart TVs within home IoT and voice-assisted ecosystems",
        ],
        "technologies": ["Embedded SoC Architecture", "T-CON & Display Panels", "Wi-Fi / HDMI-CEC / eARC", "Smart TV OS Stack"],
        "context_note": "Academic Seminar Presentation (ECE First Year) – Technology Study",
        "image_url": "/images/smart-tv-seminar.jpg",
        "repo_url": "",
        "demo_url": "",
        "is_concept": 1,
        "display_order": 7,
    },
    {
        "slug": "smart-library-management-system",
        "title": "Smart Library Management System",
        "category": "Software Projects",
        "badge": "Full-Stack Web App",
        "summary": "Full-stack library management and real-time Global Book Discovery web application built with Node.js, SQLite, Google Books API, and Open Library API.",
        "working_principle": (
            "Engineered with a zero-dependency Node.js HTTP server and SQLite (node:sqlite) paired with a responsive single-page frontend. "
            "Searches Google Books as the primary external catalogue and supplements/falls back automatically via Open Library with two-tier "
            "caching, rate-limit circuit breaking, and ISBN-10/13 deduplication. Strictly separates external catalogue discovery from "
            "librarian-verified physical inventory (accession numbers, shelves, racks, and circulation hold queues) with Public Use, "
            "Student, and Librarian access modes."
        ),
        "applications": [
            "Real-time book discovery across historical, classical, Tamil, and newly published works",
            "Librarian physical copy registration with automated bibliographic metadata import",
            "Book issue, return, renewal, overdue fine calculation, reservations, and book requests",
            "Mobile-responsive web interface accessible across desktop and smartphone browsers",
        ],
        "technologies": [
            "Node.js & SQLite",
            "Google Books & Open Library APIs",
            "REST API & CORS",
            "Responsive HTML/CSS/JS",
        ],
        "context_note": "Full-Stack Software Engineering Project – Discovery, Inventory & Circulation",
        "image_url": "/images/smart-library.png",
        "repo_url": "https://github.com/kavin236/library-website",
        "demo_url": "https://kavin236.github.io/library-website/",
        "is_concept": 0,
        "display_order": 8,
    },
]

DEFAULT_CERTIFICATES = [
    {
        "title": "MATLAB Onramp",
        "issuer": "MathWorks",
        "category": "Programming & Technology",
        "issued_date": "",
        "linkedin_post_url": "",
        "description": "Foundational self-paced training covering MATLAB syntax, array operations, plotting, scripts, and engineering computation workflows.",
        "image_url": "/certificates/matlab-onramp.jpg",
        "verified_note": "Verified certificate uploaded in JPG format.",
        "display_order": 1,
    },
    {
        "title": "Hands-Only CPR",
        "issuer": "Verified Safety & First-Aid Training",
        "category": "Workshops & Other Achievements",
        "issued_date": "",
        "linkedin_post_url": "",
        "description": "Practical emergency response awareness and hands-only cardiopulmonary resuscitation technique training.",
        "image_url": "/certificates/hands-only-cpr.jpg",
        "verified_note": "Verified certificate uploaded in JPG format.",
        "display_order": 2,
    },
    {
        "title": "Cisco Introduction to Cybersecurity",
        "issuer": "Cisco Networking Academy",
        "category": "Cybersecurity & IoT",
        "issued_date": "",
        "linkedin_post_url": "",
        "description": "Introductory cybersecurity fundamentals exploring threat landscapes, network defense principles, data protection, and online safety practices.",
        "image_url": "/certificates/cisco-cybersecurity.jpg",
        "verified_note": "Verified certificate uploaded in JPG format.",
        "display_order": 3,
    },
    {
        "title": "Cisco Introduction to IoT and Digital Transformation",
        "issuer": "Cisco Networking Academy",
        "category": "Cybersecurity & IoT",
        "issued_date": "",
        "linkedin_post_url": "",
        "description": "Foundational overview of Internet of Things (IoT) architecture, connected sensors, data flow, automation, and digital transformation.",
        "image_url": "/certificates/cisco-iot.jpg",
        "verified_note": "Verified certificate uploaded in JPG format.",
        "display_order": 4,
    },
    {
        "title": "Fusion 2026 – 24-Hour Hardware Hackathon (Runner / 2nd Prize Shield)",
        "issuer": "KPR Institute of Engineering and Technology — Dept. of First Year Engineering & IIC",
        "category": "Hackathons & Competitions",
        "issued_date": "04 – 05 December 2026",
        "linkedin_post_url": "",
        "website_url": "https://cap-hostel-attendance-production.up.railway.app",
        "repo_url": "https://github.com/kavin236/cap-hostel-attendance",
        "description": (
            "Awarded Runner (Second Prize) Shield & Trophy at the Fusion 2026 24-Hour Hardware Hackathon "
            "(Theme 1 – Smart Campus and Buildings) for building CAP – Smart Hostel Attendance Management System "
            "with Team The Outlaws."
        ),
        "image_url": "/certificates/fusion-2026-runner-trophy.jpg",
        "verified_note": "Verified Fusion 2026 Runner (Second Prize) shield/trophy photograph.",
        "display_order": 5,
    },
    {
        "title": "Fusion 2026 – 24-Hour Hardware Hackathon (Certificate of Participation)",
        "issuer": "KPR Institute of Engineering and Technology — Dept. of First Year Engineering & IIC",
        "category": "Hackathons & Competitions",
        "issued_date": "04 – 05 December 2026",
        "linkedin_post_url": "",
        "website_url": "https://cap-hostel-attendance-production.up.railway.app",
        "repo_url": "https://github.com/kavin236/cap-hostel-attendance",
        "description": (
            "Official Certificate of Participation for Kavin M (I EC-A) in FUSION 2026 – 24-Hours Hardware Hackathon "
            "on Theme 1 – Smart Campus and Buildings, organized by Dept. of First Year Engineering & IIC on 04–05 Dec 2026."
        ),
        "image_url": "/certificates/fusion-2026-certificate.jpg",
        "verified_note": "Verified official Fusion 2026 participation certificate converted to JPG.",
        "display_order": 6,
    },
    {
        "title": "Smart India Hackathon (SIH) Participation – CropGuard AI",
        "issuer": "Smart India Hackathon (SIH) · KPRIET & IIC",
        "category": "Hackathons & Competitions",
        "issued_date": "10 September 2026",
        "linkedin_post_url": "",
        "website_url": "https://cropguard-ai-ngae.onrender.com",
        "repo_url": "https://github.com/kavin236/cropguard-ai",
        "description": "Participated in the Smart India Hackathon 2026 Internal Hackathon at KPRIET & IIC (Certificate No.: KPRIET/SIIH-FC-013), building the CropGuard AI intelligent agriculture platform (SIH PS 26131).",
        "image_url": "/certificates/sih-participation.jpg",
        "verified_note": "Verified certificate uploaded in JPG format.",
        "display_order": 7,
    },
    {
        "title": "KIT International Hackathon 5.0 – Round 1 Participation",
        "issuer": "KIT International Hackathon 5.0",
        "category": "Hackathons & Competitions",
        "issued_date": "",
        "linkedin_post_url": "",
        "website_url": "https://kavin236.github.io/forest-guard-ai/",
        "repo_url": "https://github.com/kavin236/forest-guard-ai",
        "description": "Participated in Round 1 of KIT International Hackathon 5.0, contributing to the ForestGuard AI environmental monitoring concept.",
        "image_url": "/certificates/kit-hackathon-round1.jpg",
        "verified_note": "Verified certificate uploaded in JPG format.",
        "display_order": 8,
    },
    {
        "title": "Waste to Health / Waste to Wealth Project Expo – ECO DRIP",
        "issuer": "KPR Institute of Engineering and Technology — Dept. of Science & Humanities",
        "category": "Workshops & Other Achievements",
        "issued_date": "08 September 2026",
        "linkedin_post_url": "",
        "website_url": "https://eco-drip.onrender.com",
        "repo_url": "https://github.com/kavin236/eco-drip",
        "description": "Presented ECO DRIP — AI-Powered Soil Monitoring Platform for Waste to Wealth / Waste to Health Project Expo at KPRIET (Certificate No.: ANTK4E-CE000407).",
        "image_url": "/certificates/waste-to-health-expo.jpg",
        "verified_note": "Verified certificate uploaded in JPG format.",
        "display_order": 9,
    },
    {
        "title": "Data Fundamentals",
        "issuer": "IBM SkillsBuild",
        "category": "Programming & Technology",
        "issued_date": "29 November 2026",
        "linkedin_post_url": "",
        "website_url": "https://www.credly.com/badges/080736c6-863a-4152-ac00-53130bc967f6",
        "description": (
            "Course completion certificate issued by IBM SkillsBuild for satisfying the requirements "
            "of Data Fundamentals, verified via Credly digital badge."
        ),
        "image_url": "/certificates/ibm-data-fundamentals.jpg",
        "verified_note": "Verified IBM SkillsBuild course completion certificate (Credly Badge ID: 080736c6-863a-4152-ac00-53130bc967f6).",
        "display_order": 10,
    },
    {
        "title": "AI|E Workshop (Webinar)",
        "issuer": "EC-Council",
        "category": "Webinars",
        "issued_date": "28 November 2026",
        "linkedin_post_url": "",
        "description": (
            "Certificate of Participation awarded by EC-Council for attending the webinar session on "
            "AI|E Workshop presented by Vinay Gupta (Event Code: ECC-AI-2826)."
        ),
        "image_url": "/certificates/ec-council-aie-workshop-webinar.jpg",
        "verified_note": "Verified EC-Council webinar participation certificate (Event Code: ECC-AI-2826, Date: 28-11-2026) converted to JPG.",
        "display_order": 11,
    },
    {
        "title": "Anatomy of an AI Agent Hijack: Breaking Multi-Agent Workflows (Webinar)",
        "issuer": "EC-Council",
        "category": "Webinars",
        "issued_date": "18 November 2026",
        "linkedin_post_url": "",
        "description": (
            "Certificate of Participation awarded by EC-Council for attending the webinar session on "
            "Anatomy of an AI Agent Hijack: breaking multi-agent workflows, presented by Binay Roy & Maria Mehwish "
            "(Event Code: ECC-AI-1826)."
        ),
        "image_url": "/certificates/ec-council-ai-agent-hijack-webinar.jpg",
        "verified_note": "Verified EC-Council webinar participation certificate (Event Code: ECC-AI-1826, Date: 18-11-2026) converted to JPG.",
        "display_order": 12,
    },
    {
        "title": "Simulink Onramp",
        "issuer": "MathWorks",
        "category": "Engineering & Electronics",
        "issued_date": "9 December 2026",
        "linkedin_post_url": "",
        "description": (
            "100% completion of MathWorks Training Services' self-paced Simulink Onramp course (2 hours) "
            "covering block-diagram modeling, signal simulation, and engineering system workflows."
        ),
        "image_url": "/certificates/simulink-onramp.jpg",
        "verified_note": "Verified MathWorks Training Services course completion certificate (9 December 2026) converted to JPG.",
        "display_order": 13,
    },
    {
        "title": "Salesforce Administrator & App Builder",
        "issuer": "Simplilearn SkillUP",
        "category": "Programming & Technology",
        "issued_date": "18 December 2026",
        "linkedin_post_url": "",
        "description": (
            "Certificate of Completion awarded by Simplilearn SkillUP for completing the online course on "
            "Salesforce Administrator & App Builder (Certificate Code: 11181192)."
        ),
        "image_url": "/certificates/simplilearn-salesforce-admin-app-builder.jpg",
        "verified_note": "Verified Simplilearn SkillUP course completion certificate (Certificate Code: 11181192, Date: 18 December 2026) converted to JPG.",
        "display_order": 14,
    },
]

DEFAULT_SKILLS = [
    # Electronics
    {"name": "Basic Electronics", "category": "Electronics", "level": "Foundational", "notes": "Voltage, current, Ohm's law, series/parallel circuits", "display_order": 1},
    {"name": "Circuit Fundamentals", "category": "Electronics", "level": "Foundational", "notes": "Breadboarding, AC/DC circuit behavior, switching topology", "display_order": 2},
    {"name": "Electronic Components", "category": "Electronics", "level": "Beginner", "notes": "Resistors, capacitors, diodes, switches, basic LEDs & sensors", "display_order": 3},
    {"name": "Oscilloscope Fundamentals", "category": "Electronics", "level": "Beginner", "notes": "Analog CRO setup, timebase, triggering, waveform reading", "display_order": 4},
    # Programming & Technology
    {"name": "C Programming", "category": "Programming & Technology", "level": "Beginner", "notes": "Core syntax, control flow, functions, arrays & problem solving", "display_order": 5},
    {"name": "C++", "category": "Programming & Technology", "level": "Learning", "notes": "Currently learning object-oriented programming concepts", "display_order": 6},
    {"name": "HTML, CSS & JavaScript", "category": "Programming & Technology", "level": "Learning", "notes": "Currently learning responsive web layouts and interactive UI", "display_order": 7},
    {"name": "MATLAB", "category": "Programming & Technology", "level": "Beginner", "notes": "Completed MATLAB Onramp; matrix operations & engineering plots", "display_order": 8},
    # Professional Skills
    {"name": "Problem Solving", "category": "Professional Skills", "level": "Developing", "notes": "Analytical breakdown during lab builds and hackathons", "display_order": 9},
    {"name": "Team Collaboration", "category": "Professional Skills", "level": "Developing", "notes": "Working in student engineering and hackathon teams", "display_order": 10},
    {"name": "Technical Presentation", "category": "Professional Skills", "level": "Developing", "notes": "Academic seminars and project expo demonstrations", "display_order": 11},
    {"name": "Continuous Learning", "category": "Professional Skills", "level": "Core Habit", "notes": "Self-paced certifications in IoT, Cybersecurity & MATLAB", "display_order": 12},
]

DEFAULT_ACTIVITIES = [
    {
        "title": "Staircase Lamp – Maker Space Lab Build",
        "topic_type": "Maker Space",
        "summary": "Documented the hands-on two-way SPDT switching circuit build and continuity verification from the Maker Space Lab.",
        "linkedin_post_url": "",
        "date_label": "Maker Space Lab",
        "display_order": 1,
    },
    {
        "title": "Ceiling Fan Demonstration Model",
        "topic_type": "Maker Space",
        "summary": "Shared learnings on single-phase induction motor stator windings, capacitor phase-splitting, and rotor motion.",
        "linkedin_post_url": "",
        "date_label": "Maker Space Lab",
        "display_order": 2,
    },
    {
        "title": "Analog Oscilloscope Practice",
        "topic_type": "Maker Space",
        "summary": "Explored time-domain waveform inspection, probe calibration, and signal amplitude/frequency readings on a CRO.",
        "linkedin_post_url": "",
        "date_label": "Instrumentation Lab",
        "display_order": 3,
    },
    {
        "title": "MATLAB Certification (MATLAB Onramp)",
        "topic_type": "Certification",
        "summary": "Completed foundational MATLAB training for matrix computation, engineering scripts, and data visualization.",
        "linkedin_post_url": "",
        "date_label": "Online Certification",
        "display_order": 4,
    },
    {
        "title": "Cisco Cybersecurity Certification",
        "topic_type": "Certification",
        "summary": "Completed Cisco Networking Academy's Introduction to Cybersecurity covering digital defense basics and security awareness.",
        "linkedin_post_url": "",
        "date_label": "Cisco NetAcad",
        "display_order": 5,
    },
    {
        "title": "Cisco IoT Certification",
        "topic_type": "Certification",
        "summary": "Completed Cisco's Introduction to IoT and Digital Transformation exploring connected systems and sensor networks.",
        "linkedin_post_url": "",
        "date_label": "Cisco NetAcad",
        "display_order": 6,
    },
    {
        "title": "Hands-Only CPR Certification",
        "topic_type": "Certification",
        "summary": "Completed essential hands-only CPR life-saving awareness and emergency response training.",
        "linkedin_post_url": "",
        "date_label": "Safety Training",
        "display_order": 7,
    },
    {
        "title": "Smart India Hackathon (SIH) Participation – CropGuard AI",
        "topic_type": "Hackathon",
        "summary": "Participated in Smart India Hackathon 2026 (SIH PS 26131) with Team Neural Nexus, building the CropGuard AI intelligent agriculture platform.",
        "linkedin_post_url": "",
        "date_label": "10 Sep 2026",
        "display_order": 8,
    },
    {
        "title": "KIT International Hackathon 5.0 Participation",
        "topic_type": "Hackathon",
        "summary": "Participated in Round 1 of KIT International Hackathon 5.0 presenting the ForestGuard AI concept.",
        "linkedin_post_url": "",
        "date_label": "Hackathon",
        "display_order": 9,
    },
    {
        "title": "Waste to Health / Waste to Wealth Project Expo – ECO DRIP",
        "topic_type": "Project Expo",
        "summary": "Presented ECO DRIP (AI-Powered Soil Monitoring Website for Waste to Wealth) at KPRIET's Project Expo.",
        "linkedin_post_url": "",
        "date_label": "08 Sep 2026",
        "display_order": 10,
    },
    {
        "title": "Fusion 2026 – 24-Hour Hardware Hackathon (2nd Prize / Runner)",
        "topic_type": "Hackathon",
        "summary": "Won Second Prize (Runner) at KPRIET's Fusion 2026 24-Hour Hardware Hackathon with Team The Outlaws for building CAP – Smart Hostel Attendance Management System (Flask, OpenCV YuNet/SFace, SQLite, ESP32-WROOM-32, and live web dashboard).",
        "linkedin_post_url": "",
        "date_label": "04–05 Dec 2026",
        "display_order": 11,
    },
    {
        "title": "IBM SkillsBuild – Data Fundamentals Certification",
        "topic_type": "Certification",
        "summary": "Completed IBM SkillsBuild's Data Fundamentals course and earned the Credly-verified digital credential.",
        "linkedin_post_url": "",
        "date_label": "29 Nov 2026",
        "display_order": 12,
    },
    {
        "title": "EC-Council Webinar: AI|E Workshop",
        "topic_type": "Webinar",
        "summary": "Attended EC-Council's webinar session on AI|E Workshop presented by Vinay Gupta (Event Code: ECC-AI-2826).",
        "linkedin_post_url": "",
        "date_label": "28 Nov 2026",
        "display_order": 13,
    },
    {
        "title": "EC-Council Webinar: Anatomy of an AI Agent Hijack",
        "topic_type": "Webinar",
        "summary": "Attended EC-Council's webinar session on Anatomy of an AI Agent Hijack: breaking multi-agent workflows by Binay Roy & Maria Mehwish (Event Code: ECC-AI-1826).",
        "linkedin_post_url": "",
        "date_label": "18 Nov 2026",
        "display_order": 14,
    },
    {
        "title": "MathWorks Simulink Onramp Certification",
        "topic_type": "Certification",
        "summary": "Completed 100% of MathWorks Training Services' self-paced Simulink Onramp course (2 hours) on block-diagram engineering simulation.",
        "linkedin_post_url": "",
        "date_label": "09 Dec 2026",
        "display_order": 15,
    },
    {
        "title": "Simplilearn SkillUP – Salesforce Administrator & App Builder",
        "topic_type": "Certification",
        "summary": "Completed Simplilearn SkillUP's online course on Salesforce Administrator & App Builder (Certificate Code: 11181192).",
        "linkedin_post_url": "",
        "date_label": "18 Dec 2026",
        "display_order": 16,
    },
]

DEFAULT_ACHIEVEMENTS = [
    {
        "title": "Second Prize (Runner) – Fusion 2026 (24-Hour Hardware Hackathon)",
        "category": "Hackathon · 2nd Prize",
        "summary": (
            "Awarded Runner (Second Prize) on 04–05 December 2026 at KPRIET & IIC's Fusion 2026 24-Hour Hardware Hackathon "
            "(Theme 1 – Smart Campus and Buildings) with Team The Outlaws for CAP – Smart Hostel Attendance Management System "
            "(Python/Flask, OpenCV YuNet + SFace, SQLite, ESP32-WROOM-32 hardware feedback, and live web dashboard)."
        ),
        "context": "Fusion 2026 – 24-Hour Hardware Hackathon · KPRIET & IIC · Team The Outlaws",
        "website_url": "https://cap-hostel-attendance-production.up.railway.app",
        "repo_url": "https://github.com/kavin236/cap-hostel-attendance",
        "display_order": 1,
    },
    {
        "title": "Smart India Hackathon (SIH) Participant – CropGuard AI",
        "category": "Hackathon",
        "summary": "Built and presented CropGuard AI, an intelligent agriculture platform for early crop disease and pest detection under SIH Problem Statement 26131 (Team Neural Nexus).",
        "context": "Smart India Hackathon (SIH PS 26131) · CropGuard AI",
        "website_url": "https://cropguard-ai-ngae.onrender.com",
        "repo_url": "https://github.com/kavin236/cropguard-ai",
        "display_order": 2,
    },
    {
        "title": "KIT International Hackathon 5.0 – Round 1 Participant",
        "category": "Hackathon",
        "summary": "Presented the ForestGuard AI wildfire warning and environmental monitoring concept in Round 1.",
        "context": "KIT International Hackathon 5.0",
        "website_url": "https://kavin236.github.io/forest-guard-ai/",
        "repo_url": "https://github.com/kavin236/forest-guard-ai",
        "display_order": 3,
    },
    {
        "title": "Waste to Health / Waste to Wealth Project Expo – ECO DRIP",
        "category": "Project Expo",
        "summary": "Presented ECO DRIP, an AI-powered soil moisture monitoring web platform built for environmental sustainability analytics at KPRIET's Project Expo.",
        "context": "Waste to Wealth / Waste to Health Project Expo · ECO DRIP",
        "website_url": "https://eco-drip.onrender.com",
        "repo_url": "https://github.com/kavin236/eco-drip",
        "display_order": 4,
    },
]


LEGACY_PROJECT_REPOS = {
    "smart-library-management-system": "https://github.com/kavin236/smart-library-management-system",
    "forestguard-ai": "https://github.com/kavin236/FOREST-GUARD-AI",
}
ALLOWED_LINK_BACKFILL_TABLES = {
    ("projects", "slug", "demo_url"),
    ("certificates", "title", "website_url"),
    ("achievements", "title", "website_url"),
}
SEED_MIGRATIONS = [
    (
        "2026_12_30_ibm_eccouncil_certs",
        {
            "Data Fundamentals",
            "AI|E Workshop (Webinar)",
            "Anatomy of an AI Agent Hijack: Breaking Multi-Agent Workflows (Webinar)",
        },
        {
            "IBM SkillsBuild – Data Fundamentals Certification",
            "EC-Council Webinar: AI|E Workshop",
            "EC-Council Webinar: Anatomy of an AI Agent Hijack",
        },
    ),
    (
        "2026_12_30_simulink_salesforce_certs",
        {
            "Simulink Onramp",
            "Salesforce Administrator & App Builder",
        },
        {
            "MathWorks Simulink Onramp Certification",
            "Simplilearn SkillUP – Salesforce Administrator & App Builder",
        },
    ),
]


SEED_MIGRATION_ECODRIP_CROPGUARD = "2026_12_30_ecodrip_cropguard_sih"


def _apply_ecodrip_cropguard_sih_migration(conn, now: str) -> None:
    """One-time migration adding Eco Drip + CropGuard AI links and removing Smart Move concept."""
    profile_row = conn.execute("SELECT about_highlights FROM portfolio_profile WHERE id = 1").fetchone()
    if profile_row and profile_row["about_highlights"]:
        highlights = json.loads(profile_row["about_highlights"])
        updated_highlights = [
            h.replace("Smart Move, ", "").replace(", Smart Move", "") for h in highlights
        ]
        if updated_highlights != highlights:
            conn.execute(
                "UPDATE portfolio_profile SET about_highlights = ?, updated_at = ? WHERE id = 1",
                (json.dumps(updated_highlights), now),
            )

    cropguard_proj = next(p for p in DEFAULT_PROJECTS if p["slug"] == "cropguard-ai")
    conn.execute(
        """
        UPDATE projects
        SET badge = ?, summary = ?, working_principle = ?, applications = ?,
            technologies = ?, context_note = ?, repo_url = ?, demo_url = ?,
            is_concept = ?, updated_at = ?
        WHERE slug = 'cropguard-ai'
        """,
        (
            cropguard_proj["badge"],
            cropguard_proj["summary"],
            cropguard_proj["working_principle"],
            json.dumps(cropguard_proj["applications"]),
            json.dumps(cropguard_proj["technologies"]),
            cropguard_proj["context_note"],
            cropguard_proj["repo_url"],
            cropguard_proj["demo_url"],
            cropguard_proj["is_concept"],
            now,
        ),
    )

    cert_updates = {
        "Smart India Hackathon (SIH) Participation": next(
            c for c in DEFAULT_CERTIFICATES if c["title"] == "Smart India Hackathon (SIH) Participation – CropGuard AI"
        ),
        "Waste to Health Project Expo Certificate": next(
            c for c in DEFAULT_CERTIFICATES if c["title"] == "Waste to Health / Waste to Wealth Project Expo – ECO DRIP"
        ),
    }
    for old_title, target in cert_updates.items():
        conn.execute(
            """
            UPDATE certificates
            SET title = ?, issuer = ?, issued_date = ?, website_url = ?, repo_url = ?, description = ?, updated_at = ?
            WHERE title IN (?, ?)
            """,
            (
                target["title"],
                target["issuer"],
                target["issued_date"],
                target.get("website_url", ""),
                target.get("repo_url", ""),
                target["description"],
                now,
                old_title,
                target["title"],
            ),
        )

    act_updates = {
        "Smart India Hackathon (SIH) Participation": next(
            a for a in DEFAULT_ACTIVITIES if a["title"] == "Smart India Hackathon (SIH) Participation – CropGuard AI"
        ),
        "Waste to Health Project Expo": next(
            a for a in DEFAULT_ACTIVITIES if a["title"] == "Waste to Health / Waste to Wealth Project Expo – ECO DRIP"
        ),
    }
    for old_title, target in act_updates.items():
        conn.execute(
            """
            UPDATE activities
            SET title = ?, summary = ?, date_label = ?
            WHERE title IN (?, ?)
            """,
            (target["title"], target["summary"], target["date_label"], old_title, target["title"]),
        )

    conn.execute("DELETE FROM achievements WHERE title = 'Smart Move Hackathon Concept Contributor'")
    ach_updates = {
        "Smart India Hackathon (SIH) Participant": next(
            a for a in DEFAULT_ACHIEVEMENTS if a["title"] == "Smart India Hackathon (SIH) Participant – CropGuard AI"
        ),
        "Waste to Health Project Expo Participant": next(
            a for a in DEFAULT_ACHIEVEMENTS if a["title"] == "Waste to Health / Waste to Wealth Project Expo – ECO DRIP"
        ),
    }
    for old_title, target in ach_updates.items():
        conn.execute(
            """
            UPDATE achievements
            SET title = ?, summary = ?, context = ?, website_url = ?, repo_url = ?, display_order = ?
            WHERE title IN (?, ?)
            """,
            (
                target["title"],
                target["summary"],
                target["context"],
                target.get("website_url", ""),
                target.get("repo_url", ""),
                target["display_order"],
                old_title,
                target["title"],
            ),
        )


def _insert_certificate(conn, cert: dict, now: str) -> None:
    conn.execute(
        """
        INSERT INTO certificates (
            title, issuer, category, issued_date, linkedin_post_url,
            website_url, repo_url, description, image_url, verified_note, display_order, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            cert["title"],
            cert["issuer"],
            cert["category"],
            cert["issued_date"],
            cert["linkedin_post_url"],
            cert.get("website_url", ""),
            cert.get("repo_url", ""),
            cert["description"],
            cert["image_url"],
            cert["verified_note"],
            cert["display_order"],
            now,
        ),
    )


def _insert_activity(conn, act: dict) -> None:
    conn.execute(
        """
        INSERT INTO activities (title, topic_type, summary, linkedin_post_url, date_label, display_order)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (
            act["title"],
            act["topic_type"],
            act["summary"],
            act["linkedin_post_url"],
            act["date_label"],
            act["display_order"],
        ),
    )


def _backfill_external_links(
    conn,
    table: str,
    match_column: str,
    primary_url_column: str,
    items: list[dict],
    source_primary_key: str,
    now: str,
    legacy_repo_urls: dict[str, str] | None = None,
    has_updated_at: bool = True,
) -> None:
    """Backfill empty external links or superseded default repo URLs in existing seeded rows."""
    if (table, match_column, primary_url_column) not in ALLOWED_LINK_BACKFILL_TABLES:
        raise ValueError(f"Unsupported backfill target: {table}.{match_column}")

    for item in items:
        key_val = item[match_column]
        desired_primary = item.get(source_primary_key, "")
        desired_repo = item.get("repo_url", "")
        if not desired_primary and not desired_repo:
            continue

        row = conn.execute(
            f"SELECT id, {primary_url_column}, repo_url FROM {table} WHERE {match_column} = ?",
            (key_val,),
        ).fetchone()
        if not row:
            continue

        assignments: list[str] = []
        params: list = []
        if desired_primary and not row[primary_url_column]:
            assignments.append(f"{primary_url_column} = ?")
            params.append(desired_primary)

        legacy_repo = (legacy_repo_urls or {}).get(key_val)
        if desired_repo and (not row["repo_url"] or (legacy_repo and row["repo_url"] == legacy_repo)):
            assignments.append("repo_url = ?")
            params.append(desired_repo)

        if not assignments:
            continue

        if has_updated_at:
            assignments.append("updated_at = ?")
            params.append(now)
        params.append(row["id"])
        conn.execute(f"UPDATE {table} SET {', '.join(assignments)} WHERE id = ?", params)


def seed_initial_data() -> None:
    """Populate initial portfolio content and security state if tables are empty."""
    settings = get_settings()
    now = utc_now_iso()

    with get_db() as conn:
        # Ensure security state row exists
        conn.execute(
            """
            INSERT OR IGNORE INTO login_security_state
                (id, consecutive_failures, locked_until, alert_sent_for_lock)
            VALUES (1, 0, NULL, 0)
            """
        )

        # Sync initial admin username and env password hash if DB credential not overridden
        cred = conn.execute("SELECT id, password_hash FROM admin_credentials WHERE id = 1").fetchone()
        if not cred:
            conn.execute(
                """
                INSERT INTO admin_credentials (id, username, password_hash, updated_at)
                VALUES (1, ?, ?, ?)
                """,
                (settings.admin_username, settings.admin_password_hash, now),
            )
        elif not cred["password_hash"] and settings.admin_password_hash:
            conn.execute(
                """
                UPDATE admin_credentials
                SET username = ?, password_hash = ?, updated_at = ?
                WHERE id = 1
                """,
                (settings.admin_username, settings.admin_password_hash, now),
            )

        # Profile
        if not conn.execute("SELECT 1 FROM portfolio_profile WHERE id = 1").fetchone():
            conn.execute(
                """
                INSERT INTO portfolio_profile (
                    id, name, headline, description, institution, degree, academic_year,
                    about_intro, about_highlights, github_url, linkedin_url,
                    public_email, contact_message, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    1,
                    "Kavin M",
                    "Electronics & Communication Engineering Student | Aspiring Engineer | Technology Enthusiast",
                    "Exploring engineering, developing practical solutions and transforming ideas into meaningful technology.",
                    "KPR Institute of Engineering and Technology",
                    "B.E. Electronics and Communication Engineering (ECE)",
                    "First Year",
                    (
                        "I am a first-year Electronics and Communication Engineering (ECE) student at KPR Institute of "
                        "Engineering and Technology with a strong curiosity for how hardware systems and intelligent software "
                        "work together. Starting from hands-on foundational builds in the Maker Space Lab—such as two-way "
                        "lighting circuits, induction fan demonstration models, and analog oscilloscope diagnostics—I am steadily "
                        "building practical engineering intuition alongside C, C++, MATLAB, and modern web technologies. "
                        "Beyond coursework, I actively challenge myself through hackathons, technical seminars, project expos, "
                        "and self-paced certifications in cybersecurity and IoT."
                    ),
                    json.dumps(DEFAULT_HIGHLIGHTS),
                    "https://github.com/kavin236",
                    "https://www.linkedin.com/in/kavin-m-50b594438",
                    "kavin236k@gmail.com",
                    "Always open to connecting with fellow engineering students, mentors, and technology builders around electronics, embedded systems, and emerging software projects.",
                    now,
                ),
            )
        else:
            conn.execute(
                "UPDATE portfolio_profile SET public_email = 'kavin236k@gmail.com' WHERE id = 1 AND public_email = ''"
            )

        # Projects
        for item in DEFAULT_PROJECTS:
            existing = conn.execute(
                "SELECT id, repo_url, demo_url FROM projects WHERE slug = ?",
                (item["slug"],),
            ).fetchone()
            if not existing:
                conn.execute(
                    """
                    INSERT INTO projects (
                        slug, title, category, badge, summary, working_principle,
                        applications, technologies, context_note, image_url,
                        repo_url, demo_url, is_concept, display_order, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        item["slug"],
                        item["title"],
                        item["category"],
                        item["badge"],
                        item["summary"],
                        item["working_principle"],
                        json.dumps(item["applications"]),
                        json.dumps(item["technologies"]),
                        item["context_note"],
                        item["image_url"],
                        item["repo_url"],
                        item["demo_url"],
                        item["is_concept"],
                        item["display_order"],
                        now,
                    ),
                )

        _backfill_external_links(
            conn,
            "projects",
            "slug",
            "demo_url",
            DEFAULT_PROJECTS,
            "demo_url",
            now,
            legacy_repo_urls=LEGACY_PROJECT_REPOS,
            has_updated_at=True,
        )

        applied_keys = {
            row[0]
            for row in conn.execute("SELECT migration_key FROM seed_migrations").fetchall()
        }
        pending_migrations = [m for m in SEED_MIGRATIONS if m[0] not in applied_keys]
        pending_cert_titles = set().union(*(m[1] for m in pending_migrations)) if pending_migrations else set()
        pending_activity_titles = set().union(*(m[2] for m in pending_migrations)) if pending_migrations else set()

        # Certificates
        if conn.execute("SELECT COUNT(*) FROM certificates").fetchone()[0] == 0:
            for cert in DEFAULT_CERTIFICATES:
                _insert_certificate(conn, cert, now)
        else:
            # Align initial default certificate categories to the 5 Master Project categories
            category_map = {
                "MATLAB Onramp": "Programming & Technology",
                "Cisco Introduction to Cybersecurity": "Cybersecurity & IoT",
                "Cisco Introduction to IoT and Digital Transformation": "Cybersecurity & IoT",
                "Smart India Hackathon (SIH) Participation": "Hackathons & Competitions",
                "KIT International Hackathon 5.0 – Round 1 Participation": "Hackathons & Competitions",
                "Hands-Only CPR": "Workshops & Other Achievements",
                "Waste to Health Project Expo Certificate": "Workshops & Other Achievements",
            }
            for title, new_cat in category_map.items():
                conn.execute(
                    """
                    UPDATE certificates
                    SET category = ?
                    WHERE title = ? AND category IN ('Technical Certifications', 'Hackathons & Expos', 'Safety & Training')
                    """,
                    (new_cat, title),
                )
            for cert in DEFAULT_CERTIFICATES:
                if cert["title"] not in pending_cert_titles:
                    continue
                exists = conn.execute(
                    "SELECT 1 FROM certificates WHERE title = ?", (cert["title"],)
                ).fetchone()
                if not exists:
                    _insert_certificate(conn, cert, now)
            _backfill_external_links(
                conn,
                "certificates",
                "title",
                "website_url",
                DEFAULT_CERTIFICATES,
                "website_url",
                now,
                has_updated_at=True,
            )

        # Skills
        if conn.execute("SELECT COUNT(*) FROM skills").fetchone()[0] == 0:
            for skill in DEFAULT_SKILLS:
                conn.execute(
                    """
                    INSERT INTO skills (name, category, level, notes, display_order)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    (
                        skill["name"],
                        skill["category"],
                        skill["level"],
                        skill["notes"],
                        skill["display_order"],
                    ),
                )

        # Activities
        if conn.execute("SELECT COUNT(*) FROM activities").fetchone()[0] == 0:
            for act in DEFAULT_ACTIVITIES:
                _insert_activity(conn, act)
        elif pending_activity_titles:
            for act in DEFAULT_ACTIVITIES:
                if act["title"] not in pending_activity_titles:
                    continue
                exists = conn.execute(
                    "SELECT 1 FROM activities WHERE title = ?", (act["title"],)
                ).fetchone()
                if not exists:
                    _insert_activity(conn, act)

        for key, _, _ in pending_migrations:
            conn.execute(
                "INSERT OR IGNORE INTO seed_migrations (migration_key, applied_at) VALUES (?, ?)",
                (key, now),
            )

        # Achievements
        if conn.execute("SELECT COUNT(*) FROM achievements").fetchone()[0] == 0:
            for ach in DEFAULT_ACHIEVEMENTS:
                conn.execute(
                    """
                    INSERT INTO achievements (title, category, summary, context, website_url, repo_url, display_order)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        ach["title"],
                        ach["category"],
                        ach["summary"],
                        ach["context"],
                        ach.get("website_url", ""),
                        ach.get("repo_url", ""),
                        ach["display_order"],
                    ),
                )
        else:
            _backfill_external_links(
                conn,
                "achievements",
                "title",
                "website_url",
                DEFAULT_ACHIEVEMENTS,
                "website_url",
                now,
                has_updated_at=False,
            )

        if SEED_MIGRATION_ECODRIP_CROPGUARD not in applied_keys:
            _apply_ecodrip_cropguard_sih_migration(conn, now)
            conn.execute(
                "INSERT OR IGNORE INTO seed_migrations (migration_key, applied_at) VALUES (?, ?)",
                (SEED_MIGRATION_ECODRIP_CROPGUARD, now),
            )

    settings.uploads_dir.mkdir(parents=True, exist_ok=True)
    Path(settings.uploads_dir / "images").mkdir(parents=True, exist_ok=True)
    Path(settings.uploads_dir / "resume").mkdir(parents=True, exist_ok=True)
