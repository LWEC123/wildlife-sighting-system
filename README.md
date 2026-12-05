# Limpopo Wildlife Eco College - Wildlife Sighting Data Capture System

A comprehensive digital tool for wildlife sighting data collection, designed specifically for students at Limpopo Wildlife Eco College in South Africa.

## Features

1. **Complete taxonomic hierarchy** with cascading dropdowns (Group → Family → Species) that automatically filter based on previous selections
2. **South African wildlife database** including mammals, birds, reptiles, and amphibians native to South Africa
3. **Temporal data collection** with date picker, time picker, and automatic season calculation for Southern Hemisphere
4. **Spatial referencing** with GPS coordinates (including "Get Current Location" button), habitat zone selection, and distance measurement
5. **Contextual factors** including group size, observed behaviors (multiple selection), and weather conditions
6. **Full data validation** with error messaging for all required fields
7. **How it was recorded** (seen, heard, tracks, dung, nest/burrow, feeding signs), males/females/young, and bird behaviours
8. **Export functionality** to save records as CSV files
9. **➕ New species**: students add an animal that is not on the list yet (group, family ending in -idae, common name, Latin name, own notes and source). It is saved in their own **📗 My species list** on the phone, can be chosen for sightings straight away (marked `addedByStudent` in the record for the mentor to check), and can be exported as CSV
10. **Groups**: Mammals, Birds (Aves), Reptiles, Amphibians, Insects & Arthropods
11. **Tracks and signs guide** (46 Limpopo animals, with dung and other signs), track length/width/stride, and a track photo
12. **Field records** (`LWECFieldRecords.html`, portal login): sightings, 🏆 life list with LWEC course targets and Big Five, 🗺️ map, 📅 weekly summaries signed by a mentor (also in the PoE PDF), 🐾 real track photos, mentor comments, and students can correct their own sightings. Rhino and pangolin GPS is shown exactly to course staff only, blurred to about 10 km for students, in CSV exports and logbook entries. See `docs/weekly-sightings.md`.

## How Students Can Use This Tool

1. Fill in all the required fields in the form
2. The system validates inputs in real-time, showing any errors
3. After submitting valid data, the system generates a unique Sighting ID
4. Students can view the structured data representation (including the hierarchical format)
5. Data can be exported as CSV for further analysis or record-keeping

## Technical Implementation

- Progressive Web App (PWA) capabilities for offline use in remote field locations
- Responsive design works on mobile devices, tablets, and desktops
- Local storage capability for areas with limited connectivity
- Lightweight implementation focuses on core functionality

## Installation

1. Make sure all the files are in the same directory:
   - index.html
   - manifest.json
   - sw.js
   - icons/ (folder with required icons)
   
2. Host the files on a web server or GitHub Pages:
   - For GitHub Pages: Upload to your repository and enable GitHub Pages
   - Access your site at: https://[username].github.io/[repository-name]/

## Species list

`species-data.js` holds the LWEC / Limpopo bushveld species list (about 390 animals: mammals, birds, reptiles, amphibians, insects and other arthropods), each with its common name, Afrikaans name, scientific name and IUCN status where it is not Least Concern. Birds follow the IOC World Bird List. Pictures and short descriptions are looked up on Wikipedia by the scientific name when there is signal and kept on the phone. Students add missing species themselves; lecturers approve them into the shared class list.

## South African Biomes

The habitat selection includes all major South African ecosystems:

- Savanna
- Bushveld
- Fynbos
- Karoo
- Grassland
- Wetland
- Riverine
- Indigenous Forest
- Mountain
- Thicket
- Kalahari Desert

## Offline Usage

The application works offline after the initial load, allowing for use in remote field locations with poor connectivity. Data is stored locally and can be synced when an internet connection becomes available.

## Contributing

Students and faculty of Limpopo Wildlife Eco College are encouraged to suggest improvements or report issues through the college's academic channels.

## License

This project is licensed for educational use by Limpopo Wildlife Eco College.

## Required Icons

For the PWA functionality to work properly, create an "icons" folder and add the following icon sizes:
- icon-72x72.png
- icon-96x96.png
- icon-128x128.png
- icon-144x144.png
- icon-152x152.png
- icon-192x192.png
- icon-384x384.png
- icon-512x512.png
- lwec-logo.png (for the header)

## College identity and accreditation pages

Africa Expectation Safari's t/a Limpopo Wildlife Eco College · CATHSSETA Accreditation Number: 613/P/00392/2022 · QCTO Accreditation Number: 09-QCTO/SDP261022055054 · LEDET Nature Conservation: permitted Professional Hunting School Director · https://limpopowildlifeecocollege.com/

- `about.html`: About Us, legal and trading name, accreditation
- `saqa-58930-professional-hunting.html`: accredited provider for SAQA Qualification 58930
- `rpl-professional-hunting.html`: RPL for the FETC: Professional Hunting
- `contact.html`: contact details
- `accreditation.html`: full CATHSSETA accreditation scope (qualifications, skills programmes, 87 unit standards)
- `main-site-kit/`: paste-in schema, footer and About text for limpopowildlifeecocollege.com
- `SEO-GEO-CHECKLIST.md`: structured data summary and the off-site steps (CATHSSETA/QCTO listings, backlinks, Google Business Profile)
