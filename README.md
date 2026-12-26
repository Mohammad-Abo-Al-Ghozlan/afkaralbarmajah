# Afkar Al-Barmajah (IT Solutions) - 3D Interactive World

A state-of-the-art 3D interactive web application built with **Next.js**, **React Three Fiber (R3F)**, **Three.js**, **GSAP**, and **Framer Motion**. This project showcases high-performance 3D animations, custom camera rigs, interactive particle systems, and responsive layouts.

## 🚀 Technologies Used

- **Framework**: [Next.js (App Router)](https://nextjs.org/)
- **3D Rendering**: 
  - [Three.js](https://threejs.org/)
  - [@react-three/fiber](https://r3f.docs.pmnd.rs/getting-started/introduction) (React wrapper for Three.js)
  - [@react-three/drei](https://github.com/pmndrs/drei) (Useful helpers for R3F)
  - [@react-three/postprocessing](https://github.com/pmndrs/postprocessing) (Stunning visual effects)
- **Animations & Scrolling**:
  - [GSAP (GreenSock Animation Platform)](https://gsap.com/)
  - [Framer Motion](https://www.framer.com/motion/)
  - [Lenis](https://lenis.darkroom.engineering/) (Smooth scroll engine)
- **Styling**:
  - [Tailwind CSS v4](https://tailwindcss.com/)
  - [Shadcn UI](https://ui.shadcn.com/)
  - [tw-animate-css](https://github.com/tailwindlabs/tailwindcss-animate)

## 📁 Key Features & Components

- **`components/world/world-canvas.tsx`**: Picks a quality tier for the device and mounts the live scene. Falls back to `frame-player.tsx` (JPEG sequence) without WebGL2 or on software rendering.
- **`components/world/shots.ts`**: One entry per page section: camera, lighting, city power and colour grade. Start here to art-direct a scene.
- **`components/world/director.tsx`**: Blends the shots from the scroll position and drives the camera and shared uniforms.
- **`components/world/engine.tsx`, `city.tsx`**: Procedural, instanced geometry for the machine and the district.
- **`components/world/textures.ts`, `materials.ts`**: PBR texture sets baked on the GPU at start-up, and the materials that use them.
- **`components/world/floor.tsx`**: Wet paving with planar reflections.
- **`components/world/volumetric-effect.ts`, `grade-effect.ts`**: Raymarched light shafts and the final colour grade.
- **`components/world/quality.ts`**: Tier settings. Append `?quality=low|medium|high|off` to the URL to force one.
- **`components/smooth-scroll.tsx` & `lib/scroll-engine.ts`**: Lenis smooth scroll integrations synced with GSAP.

## 🛠️ Getting Started

### Prerequisites

Node.js 20 or newer with `npm`. Commit only `package-lock.json`: a second lockfile makes Vercel install from whichever one is out of date.

### Installation

1. Clone the repository:
   ```bash
   git clone git@github.com:Mohammad-Abo-Al-Ghozlan/afkaralbarmajah.git
   cd afkaralbarmajah
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.
