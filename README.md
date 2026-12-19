# 'Touille — game website with its own server

Everyone who opens your site plays together: online list, party invites, ready up.

## Put it online for free (Render)
1. Make a free account at github.com. Create a new repository called `touille` and upload every file in this folder (server.js, package.json, package-lock.json, README.md, and the `public` folder).
2. Make a free account at render.com and sign in with GitHub.
3. Click **New +** then **Web Service**, and pick your `touille` repository.
4. Settings: Runtime **Node**, Build command `npm install`, Start command `npm start`, Instance type **Free**.
5. Click **Create Web Service**. After a minute or two you get a public address like `https://touille.onrender.com`. Share it with anyone.

Note: free Render servers fall asleep after about 15 minutes with nobody on. The first visitor after that waits about 30 seconds while it wakes.

## Run it on your own computer
Install Node.js, then in this folder run `npm install` and `npm start`, and open http://localhost:3000.

To just look at it without a server, unzip and double-click `public/index.html` (the game plays solo that way).
