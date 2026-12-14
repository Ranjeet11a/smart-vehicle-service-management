# Smart Vehicle Service Management

A lightweight workshop dashboard for tracking service jobs, vehicles, and customers. This is a front-end MVP: data is stored in the browser's local storage, so no server or account is required.

## Run it

Open `index.html` in a modern browser. No package installation or build step is needed.

## Included

- Report-style public home page with Login, Sign Up, and Admin navigation.
- Login and account creation screens matching the provided project report.
- Administrator dashboard with workshop statistics and service controls.

- Workshop overview with live job counts and completed job value.
- Service job intake form with customer, vehicle, service, date, estimate, and status.
- Search and status filtering across service jobs.
- Inline job status updates.
- Vehicle and customer directories derived from service history.
- Browser local storage persistence and sample records for a first visit.
- Indian-style sample customers, Indian phone numbers and vehicle registration plates.
- INR currency and India date/number formatting.

## Notes

- This MVP uses sample workshop records and stores changes only in the current browser.
- It does not include user accounts, a shared database, payment processing, or messaging integrations.
- For a production release, connect it to a backend API and replace the sample records with authorized customer data.
