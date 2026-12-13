<div align="center">

# 🧵 CosplayShapes

_A modern web application that helps cosmakers, prop builders, and crafters generate, scale, and export precise 3D geometric shapes into flat printable patterns._

[![Live Demo](https://img.shields.io/badge/Live%20Demo-cosplayshapes.com-brightgreen?style=for-the-badge&logo=vercel)](https://cosplayshapes.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=for-the-badge)](https://github.com/RamonGebben/CosplayShapes/pulls)

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/T6T1M98RD)

</div>

---

## 🌐 Live Demo

Try the live tool directly in your browser:

👉 [**cosplayshapes.com**](https://cosplayshapes.com/)

## ✨ Key Features & Functionality

- 📐 **Parametric Shape Generation:** Customize geometric shapes (pyramids, cones, domes, armor segments) with precise real-time dimensional inputs.
- ✂️ **Instant 2D Pattern Unfolding:** Automatically convert 3D geometric shapes into flat 2D templates suitable for EVA foam, Worbla, leather, or paper crafting.
- 🖨️ **Print-Ready Exports:** Export vector/PDF patterns formatted for A4 and US Letter printing, complete with seam allowances and registration marks.
- 🎯 **Custom Scaling:** Adjust dimensions to perfectly match your body proportions and armor measurements without ruining pattern ratios.
- 💻 **Browser-Based & Lightweight:** No installation required—built for fast, responsive performance on desktop and mobile browsers.

## 📖 Product Vision

For an in-depth look at the product strategy, design principles, target user personas, and core concepts, please check out the [**PRODUCT.md**](./PRODUCT.md) document.

## 🚀 Local Development & Setup

To run the project locally on your machine:

1. **Clone the repository:**

   ```bash
   git clone https://github.com/RamonGebben/CosplayShapes.git
   cd CosplayShapes
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Start the development server:**

   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000` (or the URL output by your dev server) in your browser.

### Telling Bing about changed pages (IndexNow)

After a production deploy that changes public pages, submit the live sitemap
to [IndexNow](https://www.indexnow.org) so Bing and the other IndexNow engines
recrawl now instead of whenever they next read the sitemap:

```bash
pnpm indexnow:submit         # dry run: lists the URLs
pnpm indexnow:submit --send  # the real submission
```

The key lives in `src/utils/indexNow` and is served from `public/<key>.txt`; a
unit test keeps the two in step. Don't run it from CI on every deploy: IndexNow
asks for changed URLs, not the same full list each time.

## 🤝 Contributing

Contributions, bug reports, and pattern ideas are greatly appreciated!

1. Fork the repository.
2. Create your feature branch (`git checkout -b feature/NewShapeGenerator`).
3. Commit your changes (`git commit -m 'Add new dome shape generator'`).
4. Push to the branch (`git push origin feature/NewShapeGenerator`).
5. Open a Pull Request.

## ☕ Support

CosplayShapes is free and stays free. If it saved you some drafting, you can [leave a tip on Ko-fi](https://ko-fi.com/T6T1M98RD). No pressure either way.

## 📜 License

Distributed under the **MIT License**. See `LICENSE` for details.
