# SafeSpace school reporting portal

A lightweight, mobile-first PWA prototype for anonymous school bullying reports. Student pages, report follow-up, and the counselor demo support English and Mongolian. Locations and requested support are write-in fields. Students can attach images, audio, or other files, and record an audio message where the browser supports microphone recording.

## Run locally

Serve this directory from a local web server (service workers do not work from `file://`). For example:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. Student follow-up is at `/check-status/`, and the counselor demo is at `/admin/`.

## Privacy and deployment limits

The app does not set tracking cookies, analytics, public report feeds, comment sections, visitor lists, or leaderboards. Reports stay in IndexedDB in the same browser and device; they are not transmitted or synced to school staff. GitHub Pages and other web hosts may process connection logs outside this front-end, so the app cannot guarantee that no hosting-level visitor logs exist.

This is a demo, not a secure student reporting service. The counselor sign-in is only a UI demonstration, browser storage is not encrypted, and reports on a shared device may be exposed to someone with access to that browser. Do not collect real student reports with this version. Real use requires a school-approved backend, secure counselor authentication and authorization, protected evidence storage, retention/deletion controls, abuse prevention, and review of host logging and data-protection practices.

Images are resized and re-encoded in the browser where supported. Other file types are attached as provided and may contain identifying details. No image metadata removal is guaranteed if browser image decoding fails. The app shell has no external font or video dependencies; actual load time depends on hosting and network conditions.

Emergency numbers in the interface (101 fire, 102 police, 103 ambulance, 108 child helpline) are for Mongolia. Replace these for the school’s region before any real deployment.
