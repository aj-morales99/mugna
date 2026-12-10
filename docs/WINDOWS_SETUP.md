# Windows setup

Install Git for Windows and a current Node.js release with npm.

Clone the [public Mugna repository](https://github.com/twentyninerobotics/mugna), then run:

```powershell
git clone https://github.com/twentyninerobotics/mugna.git
cd mugna
npm ci
npm test
npm run web:dev
```

Vite prints the local address for the browser app. To run the Electron desktop app instead, use `npm start`.

For a static production build, run `npm run web:build`. GitHub Pages serves the generated `dist` folder through the repository workflow.

User maps are saved as JSON downloads on each person's device. Keep those files somewhere safe; the site does not synchronize maps across devices.
