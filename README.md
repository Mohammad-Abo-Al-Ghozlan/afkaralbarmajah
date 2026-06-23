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

- **`components/world/world-canvas.tsx`**: Main entry canvas wrapper configured for responsive 3D viewport rendering.
- **`components/world/camera-rig.tsx`**: Procedural camera rig system that aligns view angles to user scroll position and mouse movements.
- **`components/world/particles.tsx`**: High-performance interactive background particle systems.
- **`components/world/buildings.tsx` & `ground.tsx`**: Custom 3D mesh architectures representing the interactive digital world environment.
- **`components/smooth-scroll.tsx` & `lib/scroll-engine.ts`**: Lenis smooth scroll integrations synced with GSAP.

## 🛠️ Getting Started

### Prerequisites

Make sure you have Node.js and one of the package managers (`npm`, `pnpm`, or `yarn`) installed.

### Installation

1. Clone the repository:
   ```bash
   git clone git@github.com:Mohammad-Abo-Al-Ghozlan/afkaralbarmajah.git
   cd afkaralbarmajah
   ```

2. Install dependencies:
   ```bash
   pnpm install
   # or
   npm install
   ```

3. Run the development server:
   ```bash
   pnpm dev
   # or
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.
