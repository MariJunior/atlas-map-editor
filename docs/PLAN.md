# Atlas delivery plan

Atlas is a Russian-language editor for a fictional night of open studios in Saint Petersburg. Visitors can try a map on a phone, find a workshop and open its event card. Editors can place the marker at the courtyard entrance, change its appearance and test the guest experience.

## Scope and acceptance checks

| Stage | Deliverable                                                                                                               | How to verify                                                                               |
| ----- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 0     | Separate local Git repository on main, Node 24, pnpm 11.4.0, strict TypeScript, Vite, Tailwind 4 and personal credentials | Clean install, start the app and check the ignored local env file                           |
| 1     | Yandex JS API v3 via Reactify, two server functions for Geosuggest and Geocoder                                           | Resolve a suggestion by URI, place a pin, drag, confirm and open its card                   |
| 2     | White inspector, violet controls and a full map based on prototype v3                                                     | Inspect desktop and mobile layouts, loading, missing key and retry                          |
| 3     | Place by click, keyboard search or typed coordinates, move, duplicate, delete, copy appearance, detect collisions         | Confirm or cancel changes, undo and redo with multiple venues                               |
| 4     | Independent starting view, live camera, guest mode and optional fullscreen control                                        | Search or pan to the crosshair, set zoom, save, pan, preview, reset, exit by Escape or Back |
| 5     | Twelve original palettes, night variants, street, transit and POI toggles                                                 | Check geometry and label contrast at several zooms on the real map                          |
| 6     | Three marker shapes and sizes, 36 searchable icons, custom images, RGB, HEX, alpha, linear and radial gradients           | Edit stops, reuse a saved fill and verify style isolation                                   |
| 7     | One open balloon, cover and alt, text styles, border, background, CTA                                                     | Test a long description at viewport edges, focus and safe links                             |
| 8     | Mobile bottom sheet with two heights, touch controls and gestures                                                         | Exercise pinch, rotation, keyboard and safe areas in portrait and landscape                 |
| 9     | Versioned local document, Blob storage and preferences                                                                    | Reload, confirm missing positions require re-entry, test quota failures and reset           |
| 10    | Automated checks, visual QA and English README                                                                            | Run pnpm check, pnpm test:e2e and a controlled live smoke test                              |
| 11    | Separately approved GitHub repository, CI and Vercel release                                                              | Confirm terms, domains, rate limits and public access before sharing                        |

## Boundaries

Keep one React app with a reducer and separate state and action contexts. Keep camera movement and transient placement outside history. Use the same real map in both modes. Keep geographic provider types at the adapter boundary. Only test code may simulate the SDK.

Use author-provided coordinates, content and artwork in the demo. Drop provider results and coordinates of uncertain provenance from durable storage. Keep local uploads in IndexedDB and original user URLs for external pictures. Store small reusable color presets locally.

The first version excludes imagery layers, routes, clustering, accounts, remote project storage, embedding, geodata export and image editing. No proprietary assets, credentials, data schemas or internal dependencies belong in this repository.

## Release gate

- [ ] Verify Reactify, map interactions, attribution and theme combinations on a real domain.
- [ ] Check physical iOS and Android devices, reduced motion, keyboard navigation and long text.
- [ ] Confirm the permitted use of a public interactive editor with Yandex under section 5.1.4 of the [terms](https://yandex.ru/legal/maps_api/ru/).
- [ ] Obtain explicit approval for commits, remote creation, push and deployment.
- [ ] Create MariJunior/atlas-map-editor, enable CI, configure production keys and allow only the intended browser domain.
- [ ] Configure Vercel Firewall rate limits for both POST routes before exposing them. Monitor each product separately.
- [ ] Add the verified public URL and permitted release media to the README.
