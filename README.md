# SafeSpace school reporting portal

A mobile-first Progressive Web App prototype for an anonymous school bullying report flow. It includes a student report form, a case-code follow-up thread, and a counselor dashboard.

## Run locally

Serve this directory from a local web server (service workers do not work from `file://`). For example:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. The reporting form is at `/`, student follow-up is at `/check-status/`, and the counselor workspace is at `/admin/`.

The demo counselor login is `counselor` / `schoolhelp`. Reports are kept in IndexedDB in the same browser and on the same device. The demo does not transmit reports to a school or sync data across devices. The administrator login is only a UI demonstration and is not access control.

## Before real school use

This is a front-end prototype, not a production reporting system. Do not collect real student reports with it. Production use needs a school-approved backend and data-protection review, including server-side counselor authentication and authorization, encrypted database and file storage, secure case-code verification, retention/deletion controls, abuse prevention, incident response, and an accessible human support process. Configure hosting and infrastructure not to retain student submission IP addresses, user-agent strings, or device fingerprints. No client-side app can guarantee that hosting, network, or browser infrastructure does not log connection data.

The current app uses local browser storage, has a sample counselor password in the UI, and does not encrypt stored records. Image files are re-encoded in the browser where supported to remove common metadata; if decoding fails the original file is kept, so metadata removal is not guaranteed. Local demo reports can disappear if browser data is cleared. The offline shell only caches app files; reports and follow-up are not synchronized.

Emergency contact numbers shown in the interface (101 fire, 102 police, 103 ambulance, 108 child helpline) are for Mongolia. Replace these for the school’s country and region before deployment.

## Included files

- `index.html`, `check-status/index.html`, `admin/index.html`: direct route shells for static hosting.
- `app.js`, `style.css`: student, follow-up, and counselor experiences.
- `manifest.json`, `sw.js`, `icon.svg`: installable PWA shell and offline app assets.
