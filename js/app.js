// =========================================================================
    // 1. PROJECT DATA (JSON Schema matching user specification)
    // =========================================================================
    let PROJECTS_DATA = [];

    // Unique text color per discipline/tag
    const TAG_COLORS = {
      "C++":          "text-cyan-400 bg-cyan-500/10 border-cyan-500/25",
      "QML":          "text-emerald-400 bg-emerald-500/10 border-emerald-500/25",
      "Microcontroller": "text-rose-400 bg-rose-500/10 border-rose-500/25",
      "Fusion360":       "text-orange-400 bg-orange-500/10 border-orange-500/25",
      "Python":       "text-amber-300 bg-amber-500/10 border-amber-500/25",
      "Pygame":       "text-lime-400 bg-lime-500/10 border-lime-500/25",
      "Physics":      "text-fuchsia-400 bg-fuchsia-500/10 border-fuchsia-500/25",
      "React":        "text-sky-400 bg-sky-500/10 border-sky-500/25",
      "Java":         "text-red-400 bg-red-500/10 border-red-500/25",
      "Algorithms":   "text-indigo-400 bg-indigo-500/10 border-indigo-500/25",
      "PCB":          "text-teal-400 bg-teal-500/10 border-teal-500/25",
      "Linux":        "text-yellow-300 bg-yellow-500/10 border-yellow-500/25",
      "TypeScript":   "text-blue-400 bg-blue-500/10 border-blue-500/25"
    };

    function getTagClass(name) {
      return TAG_COLORS[name] || "text-gray-300 bg-white/5 border-white/10";
    }

    // =========================================================================
    // 2. APPLICATION STATE & ROUTER
    // =========================================================================
    const state = {
      route: "home", // home | projects | project-detail | extras | about
      projectSlug: null,
      activeFilter: "All",
      splashDismissed: false,
      nodeAnimId: null,
      tachAnimId: null
    };

    const mainEl = document.getElementById("app-main");

    function showToast(message) {
      const toast = document.getElementById("toast");
      const msgEl = document.getElementById("toast-msg");
      if (!toast || !msgEl) return;
      msgEl.textContent = message;
      toast.classList.remove("opacity-0", "translate-y-3");
      toast.classList.add("opacity-100", "translate-y-0");
      clearTimeout(toast._timer);
      toast._timer = setTimeout(() => {
        toast.classList.add("opacity-0", "translate-y-3");
        toast.classList.remove("opacity-100", "translate-y-0");
      }, 2600);
    }

    function stopBackgroundAnimations() {
      if (state.nodeAnimId) {
        cancelAnimationFrame(state.nodeAnimId);
        state.nodeAnimId = null;
      }
      if (state.tachAnimId) {
        cancelAnimationFrame(state.tachAnimId);
        state.tachAnimId = null;
      }
    }

    function navigate(route, slug = null, updateHash = true) {
      stopBackgroundAnimations();
      state.route = route;
      state.projectSlug = slug;

      if (updateHash) {
        if (route === "project-detail" && slug) {
          window.location.hash = `#/${slug}/`;
        } else {
          window.location.hash = `#/${route}`;
        }
      }

      updateNavHighlight();
      renderView();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function syncRouteFromHash() {
      const raw = window.location.hash.replace(/^#\/?|\/$/g, "").trim();
      if (!raw || raw === "home") {
        navigate("home", null, false);
        return;
      }
      if (raw === "projects" || raw === "extras" || raw === "about") {
        navigate(raw, null, false);
        return;
      }
      // Check if hash matches a dedicated project URL (e.g., #/EmbeddedCAN/)
      const matched = PROJECTS_DATA.find(
        p => p.slug.toLowerCase() === raw.toLowerCase()
      );
      if (matched) {
        navigate("project-detail", matched.slug, false);
      } else {
        navigate("home", null, false);
      }
    }

    function updateNavHighlight() {
      const currentTab = state.route === "project-detail" ? "projects" : state.route;
      document.querySelectorAll(".nav-link").forEach(btn => {
        const r = btn.getAttribute("data-route");
        if (r === currentTab) {
          btn.classList.add("bg-white/[0.10]", "text-white", "shadow-sm");
          btn.classList.remove("text-gray-400");
        } else {
          btn.classList.remove("bg-white/[0.10]", "text-white", "shadow-sm");
          btn.classList.add("text-gray-400");
        }
      });
    }

    // =========================================================================
    // 3. SPLASH SCREEN CONTROLLER
    // =========================================================================
    const splashEl = document.getElementById("splash-screen");
    let splashTimeout = null;

    function dismissSplash() {
      if (state.splashDismissed) return;
      state.splashDismissed = true;
      clearTimeout(splashTimeout);
      splashEl.classList.add("splitting");
      setTimeout(() => {
        splashEl.style.display = "none";
      }, 880);
    }

    function replaySplash() {
      state.splashDismissed = false;
      splashEl.style.display = "flex";
      // Force reflow before removing splitting class
      void splashEl.offsetWidth;
      splashEl.classList.remove("splitting");
      clearTimeout(splashTimeout);
      splashTimeout = setTimeout(dismissSplash, 2100);
    }

    splashEl.addEventListener("click", dismissSplash);
    document.getElementById("brand-btn").addEventListener("click", () => {
      replaySplash();
      navigate("home");
    });

    // =========================================================================
    // 4. VIEW RENDERERS
    // =========================================================================
    function renderView() {
      if (state.route === "home") renderHome();
      else if (state.route === "projects") renderProjects();
      else if (state.route === "project-detail") renderProjectDetail(state.projectSlug);
      else if (state.route === "extras") renderExtras();
      else if (state.route === "about") renderAbout();

      if (window.lucide) {
        lucide.createIcons();
      }
    }

    // --- HOME VIEW ---
    function renderHome() {
      const featuredProjects = [...PROJECTS_DATA]
        .filter(p => p.featured)
        .sort((a, b) => b.popularity - a.popularity)
        .slice(0, 3);

      mainEl.innerHTML = `
        <section class="relative overflow-hidden min-h-[calc(100vh-8rem)] flex flex-col justify-center">
          <!-- Interactive Node Network Canvas -->
          <canvas id="node-network-canvas" class="absolute inset-0 w-full h-full pointer-events-none"></canvas>

          <div class="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-24 view-enter">
            <div class="flex flex-col md:flex-row items-center gap-8 md:gap-12">
              <!-- Profile Avatar / Tech Emblem -->
              <div class="avatar-float shrink-0 relative">
                <div class="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl bg-[#11141b] border border-sky-400/30 shadow-[0_0_50px_-12px_rgba(56,189,248,0.35)] flex items-center justify-center relative overflow-hidden group">
                  <div class="absolute inset-0 bg-gradient-to-br from-sky-500/10 via-transparent to-purple-500/15"></div>
                  <img 
                    src="../assets/projects/profilePicture.jpg" 
                    alt="Avatar" 
                    class="w-full h-full object-cover" 
                  />
                </div>
                <span class="absolute -bottom-2 -right-2 px-2.5 py-1 rounded-full bg-[#171b24] border border-white/15 text-[11px] font-mono text-emerald-400 shadow-lg">
                  Developer
                </span>
              </div>

              <!-- Hero Copy -->
              <div class="text-center md:text-left">
                <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs font-mono text-gray-400 mb-4">
                  <i data-lucide="cpu" class="w-3.5 h-3.5 text-sky-400"></i>
                  Embedded Systems &bull; Software Engineering
                </div>
                <h1 class="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white">
                  Shannon <span class="text-gray-500 font-light">/</span> <span class="text-sky-400">Software</span>
                </h1>
                <p class="mt-4 text-base sm:text-lg text-gray-400 max-w-2xl leading-relaxed">
                  A technical archive of hardware builds, C++ embedded systems, CAD enclosures, and Python games &mdash; built to document engineering challenges and share working code.
                </p>

                <div class="mt-7 flex flex-wrap items-center justify-center md:justify-start gap-3">
                  <button id="hero-projects-btn" type="button" class="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm transition-all flex items-center gap-2 shadow-lg shadow-sky-500/20">
                    <span>Explore Projects</span>
                    <i data-lucide="arrow-right" class="w-4 h-4"></i>
                  </button>
                  <button id="hero-about-btn" type="button" class="px-5 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.10] border border-white/10 text-gray-200 font-medium text-sm transition-all flex items-center gap-2">
                    <i data-lucide="file-text" class="w-4 h-4 text-gray-400"></i>
                    <span>About &amp; Resume</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Featured Strip -->
            <div class="mt-16 pt-10 border-t border-white/[0.07]">
              <div class="flex items-center justify-between mb-5">
                <h2 class="text-sm font-mono uppercase tracking-wider text-gray-400 flex items-center gap-2">
                  <i data-lucide="star" class="w-4 h-4 text-amber-400 fill-amber-400"></i>
                  Featured Highlights
                </h2>
                <button id="home-view-all-btn" type="button" class="text-xs font-mono text-sky-400 hover:text-sky-300 transition-colors">
                  View all (${PROJECTS_DATA.length}) &rarr;
                </button>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
                ${featuredProjects.map(p => renderProjectCardHTML(p)).join("")}
              </div>
            </div>
          </div>
        </section>
      `;

      initNodeNetwork();
      attachProjectCardListeners();

      document.getElementById("hero-projects-btn").addEventListener("click", () => navigate("projects"));
      document.getElementById("hero-about-btn").addEventListener("click", () => navigate("about"));
      document.getElementById("home-view-all-btn").addEventListener("click", () => navigate("projects"));
    }

    // --- INTERACTIVE NODE NETWORK CANVAS ---
    function initNodeNetwork() {
      const canvas = document.getElementById("node-network-canvas");
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      let width = (canvas.width = canvas.parentElement.offsetWidth);
      let height = (canvas.height = canvas.parentElement.offsetHeight);

      const mouse = { x: -9999, y: -9999, radius: 150 };
      const nodeCount = Math.min(70, Math.max(32, Math.floor((width * height) / 17000)));
      const nodes = Array.from({ length: nodeCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        r: Math.random() * 1.8 + 1.1
      }));

      const onResize = () => {
        if (!document.getElementById("node-network-canvas")) {
          window.removeEventListener("resize", onResize);
          return;
        }
        width = canvas.width = canvas.parentElement.offsetWidth;
        height = canvas.height = canvas.parentElement.offsetHeight;
      };

      const onMouseMove = (e) => {
        const rect = canvas.getBoundingClientRect();
        mouse.x = e.clientX - rect.left;
        mouse.y = e.clientY - rect.top;
      };

      const onMouseLeave = () => {
        mouse.x = -9999;
        mouse.y = -9999;
      };

      window.addEventListener("resize", onResize);
      canvas.parentElement.addEventListener("mousemove", onMouseMove);
      canvas.parentElement.addEventListener("mouseleave", onMouseLeave);

      function tick() {
        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          n.x += n.vx;
          n.y += n.vy;

          if (n.x < 0 || n.x > width) n.vx *= -1;
          if (n.y < 0 || n.y > height) n.vy *= -1;

          // Subtle mouse interaction
          const dxM = mouse.x - n.x;
          const dyM = mouse.y - n.y;
          const distM = Math.hypot(dxM, dyM);
          if (distM < mouse.radius && distM > 0) {
            const force = (mouse.radius - distM) / mouse.radius;
            n.x -= (dxM / distM) * force * 0.9;
            n.y -= (dyM / distM) * force * 0.9;
          }

          // Draw node
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
          ctx.fillStyle = distM < mouse.radius ? "rgba(56, 189, 248, 0.75)" : "rgba(156, 163, 175, 0.35)";
          ctx.fill();

          // Connect to nearby nodes
          for (let j = i + 1; j < nodes.length; j++) {
            const m = nodes[j];
            const dist = Math.hypot(n.x - m.x, n.y - m.y);
            if (dist < 130) {
              const alpha = (1 - dist / 130) * 0.18;
              ctx.beginPath();
              ctx.moveTo(n.x, n.y);
              ctx.lineTo(m.x, m.y);
              ctx.strokeStyle = `rgba(148, 163, 184, ${alpha})`;
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          }

          // Connect to cursor
          if (distM < mouse.radius) {
            const alpha = (1 - distM / mouse.radius) * 0.35;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        state.nodeAnimId = requestAnimationFrame(tick);
      }

      tick();
    }

    // --- PROJECTS VIEW ---
    function renderProjectCardHTML(p) {
      const tierClass = `tier-${p.tier || "grey"}`;
      const badgesHTML = `
        <div class="absolute top-3 right-3 flex items-center gap-1.5 z-10">
          ${p.inProgress ? `
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-amber-500/20 text-amber-300 border border-amber-400/35 backdrop-blur-md">
              In-Progress
            </span>
          ` : ""}
          ${p.featured ? `
            <span class="w-7 h-7 rounded-full bg-black/55 border border-amber-400/40 backdrop-blur-md flex items-center justify-center text-amber-400" title="Favorite Project">
              <i data-lucide="star" class="w-3.5 h-3.5 fill-amber-400"></i>
            </span>
          ` : ""}
        </div>
      `;

      const tagsHTML = p.tags.map(t => `
        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium border ${getTagClass(t.name)}">
          ${t.name}
        </span>
      `).join("");

      return `
        <article
          data-project-slug="${p.slug}"
          tabindex="0"
          role="button"
          aria-label="Open ${p.title}"
          class="project-card ${tierClass} rounded-2xl overflow-hidden flex flex-col cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-400/60"
        >
          <div class="relative aspect-[4/3] w-full overflow-hidden bg-black/40">
            <img src="${p.thumbnail}" alt="${p.title}" class="w-full h-full object-cover transition-transform duration-500 hover:scale-105" />
            <div class="absolute inset-0 bg-gradient-to-t from-[#11141b] via-transparent to-black/20"></div>
            ${badgesHTML}
          </div>

          <div class="p-5 flex-1 flex flex-col">
            <div class="flex items-center justify-between gap-2 text-[11px] font-mono text-gray-400 mb-1.5">
              <span>${p.date}</span>
              <span class="text-gray-500">${p.categories.join(" / ")}</span>
            </div>
            <h3 class="text-lg font-semibold text-white leading-snug mb-2">${p.title}</h3>
            <p class="text-sm text-gray-400 leading-relaxed mb-4 flex-1">${p.summary}</p>
            <div class="flex flex-wrap gap-1.5 pt-3 border-t border-white/[0.06]">
              ${tagsHTML}
            </div>
          </div>
        </article>
      `;
    }

    function renderProjects() {
      const filters = ["All", "Featured", "Software", "Hardware", "Team"];

      // Filter and sort by hidden "popularity" stat descending
      const filtered = PROJECTS_DATA
        .filter(p => {
          if (state.activeFilter === "All") return true;
          if (state.activeFilter === "Featured") return p.featured;
          return p.categories.includes(state.activeFilter);
        })
        .sort((a, b) => b.popularity - a.popularity);

      mainEl.innerHTML = `
        <section class="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 view-enter">
          <div class="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div>
              <h1 class="text-3xl sm:text-4xl font-bold text-white tracking-tight">Projects</h1>
              <p class="mt-2 text-sm sm:text-base text-gray-400">
                Sorted by personal favorites &amp; complexity. Gold and purple cards highlight flagship builds.
              </p>
            </div>

            <!-- Filter Pills -->
            <div class="flex flex-wrap items-center gap-1.5 bg-[#11141b] p-1.5 rounded-2xl border border-white/[0.07]">
              ${filters.map(f => {
                const active = state.activeFilter === f;
                return `
                  <button
                    type="button"
                    data-filter="${f}"
                    class="filter-btn px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition-all ${
                      active
                        ? "bg-sky-500 text-slate-950 font-semibold shadow-sm"
                        : "text-gray-400 hover:text-white hover:bg-white/[0.05]"
                    }"
                  >${f}</button>
                `;
              }).join("")}
            </div>
          </div>

          <!-- 2-3 Column Grid -->
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            ${filtered.map(p => renderProjectCardHTML(p)).join("")}
          </div>
        </section>
      `;

      document.querySelectorAll(".filter-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          state.activeFilter = btn.getAttribute("data-filter");
          renderProjects();
          if (window.lucide) lucide.createIcons();
        });
      });

      attachProjectCardListeners();
    }

    function attachProjectCardListeners() {
      document.querySelectorAll("[data-project-slug]").forEach(card => {
        const openProject = () => {
          const slug = card.getAttribute("data-project-slug");
          navigate("project-detail", slug);
        };
        card.addEventListener("click", openProject);
        card.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openProject();
          }
        });
      });
    }

    // --- PROJECT INFO SCREEN ---
    function renderProjectDetail(slug) {
      const p = PROJECTS_DATA.find(item => item.slug === slug) || PROJECTS_DATA[0];
      const tagsHTML = p.tags.map(t => `
        <span class="px-3 py-1 rounded-full text-xs font-mono font-medium border ${getTagClass(t.name)}">${t.name}</span>
      `).join("");

      mainEl.innerHTML = `
        <section class="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-12 view-enter">
          <!-- Breadcrumb -->
          <div class="flex items-center justify-between gap-4 mb-6">
            <button id="back-to-projects" type="button" class="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors font-mono">
              <i data-lucide="arrow-left" class="w-4 h-4"></i>
              Back to Projects
            </button>
            <span class="text-xs font-mono text-gray-500">${p.url}</span>
          </div>

          <!-- Header Card -->
          <div class="tier-${p.tier || "grey"} rounded-3xl p-6 sm:p-8 mb-8 relative overflow-hidden">
            <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div class="flex items-center gap-2 text-xs font-mono text-gray-400">
                <i data-lucide="calendar" class="w-3.5 h-3.5"></i>
                <span>${p.date}</span>
                <span>&bull;</span>
                <span>${p.categories.join(" / ")}</span>
              </div>

              <div class="flex items-center gap-2">
                ${p.inProgress ? `<span class="px-2.5 py-0.5 rounded-full text-xs font-mono bg-amber-500/20 text-amber-300 border border-amber-400/35">In-Progress</span>` : ""}
                ${p.featured ? `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono bg-amber-400/15 text-amber-300 border border-amber-400/30"><i data-lucide="star" class="w-3 h-3 fill-amber-400"></i> Featured</span>` : ""}
              </div>
            </div>

            <h1 class="text-2xl sm:text-4xl font-bold text-white tracking-tight mb-3">${p.title}</h1>
            <p class="text-base sm:text-lg text-gray-300 leading-relaxed mb-6">${p.summary}</p>

            <div class="flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-white/[0.08]">
              <div class="flex flex-wrap gap-2">${tagsHTML}</div>
              ${p.githubUrl ? `
                <a href="${p.githubUrl}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-slate-950 hover:bg-gray-200 font-semibold text-sm transition-colors shadow-lg">
                  <i data-lucide="github" class="w-4 h-4"></i>
                  <span>View Source on GitHub</span>
                </a>
              ` : ""}
            </div>
          </div>

          <!-- Media Gallery (Video + Images) -->
          <div class="mb-10">
            <h2 class="text-sm font-mono uppercase tracking-wider text-gray-400 mb-4 flex items-center gap-2">
              <i data-lucide="film" class="w-4 h-4 text-sky-400"></i>
              Media &amp; Demos
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
              ${p.media.map((m, idx) => {
                if (m.type === "video") {
                  if (m.src) {
                    const autoplay = m.autoplay !== false ? "autoplay" : "";
                    const muted = m.muted !== false ? "muted" : "";
                    const loop = m.loop !== false ? "loop" : "";
                    const controls = m.controls === true ? "controls" : "";

                    return `
                      <div class="rounded-2xl bg-[#11141b] border border-white/[0.08] overflow-hidden">
                        <video ${autoplay} ${muted} ${loop} ${controls} playsinline class="w-full aspect-video bg-black" poster="${p.thumbnail}">
                          <source src="${m.src}" type="video/mp4" />
                        </video>
                        <p class="px-4 py-3 text-xs font-mono text-gray-400">${m.caption}</p>
                      </div>
                    `;
                  }
                  // Interactive Canvas Telemetry Demo when no .mp4 file is attached yet
                  return `
                    <div class="rounded-2xl bg-[#11141b] border border-white/[0.08] overflow-hidden flex flex-col">
                      <div class="relative aspect-video bg-[#07090d] flex items-center justify-center">
                        <canvas id="sim-video-canvas" class="w-full h-full"></canvas>
                        <span class="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/60 border border-white/10 text-[10px] font-mono text-sky-400">
                          MP4 PREVIEW / LIVE TELEMETRY SIM
                        </span>
                      </div>
                      <p class="px-4 py-3 text-xs font-mono text-gray-400">${m.caption}</p>
                    </div>
                  `;
                }
                return `
                  <div class="rounded-2xl bg-[#11141b] border border-white/[0.08] overflow-hidden group cursor-pointer media-zoom-item" data-img-src="${m.src}" data-img-caption="${m.caption}">
                    <div class="relative aspect-video overflow-hidden bg-black/40">
                      <img src="${m.src}" alt="${m.caption}" class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                      <span class="absolute bottom-2.5 right-2.5 p-1.5 rounded-lg bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                        <i data-lucide="maximize-2" class="w-3.5 h-3.5"></i>
                      </span>
                    </div>
                    <p class="px-4 py-3 text-xs font-mono text-gray-400">${m.caption}</p>
                  </div>
                `;
              }).join("")}
            </div>
          </div>

          <!-- Standardized 4 Sections -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div class="rounded-2xl bg-[#11141b] border border-white/[0.08] p-6">
              <h3 class="text-sm font-mono uppercase tracking-wider text-sky-400 mb-3 flex items-center gap-2">
                <i data-lucide="book-open" class="w-4 h-4"></i> Overview
              </h3>
              <p class="text-sm text-gray-300 leading-relaxed">${p.sections.overview}</p>
            </div>

            <div class="rounded-2xl bg-[#11141b] border border-white/[0.08] p-6">
              <h3 class="text-sm font-mono uppercase tracking-wider text-emerald-400 mb-3 flex items-center gap-2">
                <i data-lucide="layers" class="w-4 h-4"></i> Tech Stack
              </h3>
              <p class="text-sm text-gray-300 leading-relaxed">${p.sections.techStack}</p>
            </div>

            <div class="rounded-2xl bg-[#11141b] border border-white/[0.08] p-6">
              <h3 class="text-sm font-mono uppercase tracking-wider text-purple-400 mb-3 flex items-center gap-2">
                <i data-lucide="cpu" class="w-4 h-4"></i> Hardware / Architecture
              </h3>
              <p class="text-sm text-gray-300 leading-relaxed">${p.sections.architecture}</p>
            </div>

            <div class="rounded-2xl bg-[#11141b] border border-white/[0.08] p-6">
              <h3 class="text-sm font-mono uppercase tracking-wider text-amber-400 mb-3 flex items-center gap-2">
                <i data-lucide="wrench" class="w-4 h-4"></i> Key Challenges
              </h3>
              <p class="text-sm text-gray-300 leading-relaxed">${p.sections.challenges}</p>
            </div>
          </div>
        </section>
      `;

      document.getElementById("back-to-projects").addEventListener("click", () => navigate("projects"));

      // Lightbox handlers
      document.querySelectorAll(".media-zoom-item").forEach(el => {
        el.addEventListener("click", () => {
          const modal = document.getElementById("lightbox-modal");
          document.getElementById("lightbox-img").src = el.getAttribute("data-img-src");
          document.getElementById("lightbox-caption").textContent = el.getAttribute("data-img-caption");
          modal.classList.remove("hidden");
          modal.classList.add("flex");
        });
      });

      // Simulated Tachometer Sweep Demo if canvas is present
      initTachSim();
    }

    function initTachSim() {
      const canvas = document.getElementById("sim-video-canvas");
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      canvas.width = 640;
      canvas.height = 360;
      let t = 0;

      function draw() {
        t += 0.03;
        const rpm = 800 + (Math.sin(t) * 0.5 + 0.5) * 6200;
        const pct = rpm / 8000;

        ctx.fillStyle = "#07090d";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const cx = canvas.width / 2;
        const cy = canvas.height / 2 + 12;
        const r = 115;

        // Track arc
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25);
        ctx.strokeStyle = "rgba(255,255,255,0.08)";
        ctx.lineWidth = 14;
        ctx.lineCap = "round";
        ctx.stroke();

        // Active sweep arc
        const endAngle = Math.PI * 0.75 + pct * (Math.PI * 1.5);
        const grad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
        grad.addColorStop(0, "#38bdf8");
        grad.addColorStop(0.7, "#a855f7");
        grad.addColorStop(1, "#f43f5e");

        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI * 0.75, endAngle);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 14;
        ctx.lineCap = "round";
        ctx.stroke();

        // Readout
        ctx.fillStyle = "#f9fafb";
        ctx.font = "bold 38px JetBrains Mono, monospace";
        ctx.textAlign = "center";
        ctx.fillText(Math.round(rpm).toString(), cx, cy + 8);

        ctx.fillStyle = "#9ca3af";
        ctx.font = "12px JetBrains Mono, monospace";
        ctx.fillText("RPM // 60 FPS SOCKETCAN", cx, cy + 32);

        state.tachAnimId = requestAnimationFrame(draw);
      }

      draw();
    }

    // --- EXTRAS VIEW ---
    function renderExtras() {
      const extras = [
        {
          icon: "heart",
          color: "text-rose-400",
          title: "Wife, Friends & Cats",
          body: "Outside of engineering, I spend most of my downtime with my wife, close friends, and our cats. Whether it's weekend coffee runs or troubleshooting something in the garage together, they keep life grounded."
        },
        {
          icon: "gamepad-2",
          color: "text-purple-400",
          title: "Games I Enjoy",
          body: "Big fan of tactical co-op, sim-racing, and indie sandbox games. Studying how game loops and physics feel in practice directly inspires the Python arcade projects I build on the side."
        },
        {
          icon: "mountain",
          color: "text-emerald-400",
          title: "Outdoor Sports",
          body: "I love getting outdoors whenever the weather cooperates — hiking, cycling, and seasonal outdoor sports to step away from screens and reset."
        },
        {
          icon: "wrench",
          color: "text-sky-400",
          title: "Tinkering & Home Lab",
          body: "Self-hosting services on Linux, designing 3D-printed brackets in Fusion, and wiring up automotive electronics on the bench."
        }
      ];

      mainEl.innerHTML = `
        <section class="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 view-enter">
          <div class="mb-8">
            <h1 class="text-3xl sm:text-4xl font-bold text-white tracking-tight">Extras</h1>
            <p class="mt-2 text-sm sm:text-base text-gray-400">
              Life away from the terminal &mdash; hobbies, outdoor sports, games, and family.
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            ${extras.map(item => `
              <div class="rounded-2xl bg-[#11141b] border border-white/[0.08] hover:border-white/20 p-6 transition-all">
                <div class="w-10 h-10 rounded-xl bg-white/[0.05] border border-white/10 flex items-center justify-center mb-4 ${item.color}">
                  <i data-lucide="${item.icon}" class="w-5 h-5"></i>
                </div>
                <h2 class="text-lg font-semibold text-white mb-2">${item.title}</h2>
                <p class="text-sm text-gray-400 leading-relaxed">${item.body}</p>
              </div>
            `).join("")}
          </div>
        </section>
      `;
    }

    // --- ABOUT / RESUME VIEW ---
    function renderAbout() {
      const timeline = [
        {
          period: "2026 — Present",
          role: "Embedded & Software Engineer",
          detail: "Building SocketCAN telemetry tools, Qt/QML instrument clusters, and self-hosted Linux services."
        },
        {
          period: "2025 — 2026",
          role: "Senior Capstone & Hardware Systems",
          detail: "Designed hybrid CNC/3D-printed enclosures in Fusion 360 alongside custom STM32 sensor PCBs."
        },
        {
          period: "2023 — 2025",
          role: "Software & Game Physics Foundations",
          detail: "Built 2D rigid-body physics engines in Python, Java pathfinding visualizers, and React dashboards."
        }
      ];

      mainEl.innerHTML = `
        <section class="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 view-enter">
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <!-- Left Column: Bio + Actions -->
            <div class="lg:col-span-2 space-y-8">
              <div class="rounded-3xl bg-[#11141b] border border-white/[0.08] p-6 sm:p-8">
                <h1 class="text-3xl sm:text-4xl font-bold text-white tracking-tight mb-4">About Me</h1>
                <p class="text-gray-300 leading-relaxed mb-4">
                  I'm Shannon, a software and hardware engineer focused on the intersection of embedded C++, Linux systems, CAD/hardware integration, and responsive web interfaces.
                </p>
                <p class="text-gray-400 leading-relaxed mb-6">
                  This site is my living engineering archive &mdash; self-hosted on Linux using plain HTML, CSS, and JavaScript to keep things fast, transparent, and easy to expand.
                </p>

                <div class="flex flex-wrap items-center gap-3">
                  <a
                    href="../assets/projects/resume.pdf"
                    download="Derek_Shannon_Resume.pdf"
                    class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm transition-colors"
                  >
                    <i data-lucide="download" class="w-4 h-4"></i>
                    <span>Download PDF Resume</span>
                  </a>
                  <button id="copy-email-btn" type="button" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-gray-200 text-sm font-mono transition-colors">
                    <i data-lucide="copy" class="w-4 h-4 text-sky-400"></i>
                    <span>shannonderek56@gmail.com</span>
                  </button>
                  <a href="https://github.com/Derek-Shannon" target="_blank" rel="noopener noreferrer" class="p-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.10] border border-white/10 text-gray-300 hover:text-white transition-colors" aria-label="GitHub">
                    <i data-lucide="github" class="w-4 h-4"></i>
                  </a>
                  <a href="https://www.linkedin.com/in/derek-shannon/" target="_blank" rel="noopener noreferrer" class="p-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.10] border border-white/10 text-gray-300 hover:text-white transition-colors" aria-label="LinkedIn">
                    <i data-lucide="linkedin" class="w-4 h-4"></i>
                  </a>
                </div>
              </div>

              <!-- Timeline -->
              <div class="rounded-3xl bg-[#11141b] border border-white/[0.08] p-6 sm:p-8">
                <h2 class="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                  <i data-lucide="git-commit-horizontal" class="w-5 h-5 text-purple-400"></i>
                  Engineering Timeline
                </h2>
                <div class="space-y-6 border-l border-white/10 pl-5 ml-2">
                  ${timeline.map(t => `
                    <div class="relative">
                      <span class="absolute -left-[25px] top-1.5 w-2.5 h-2.5 rounded-full bg-sky-400 ring-4 ring-[#11141b]"></span>
                      <span class="text-xs font-mono text-sky-400">${t.period}</span>
                      <h3 class="text-base font-semibold text-white mt-0.5">${t.role}</h3>
                      <p class="text-sm text-gray-400 mt-1">${t.detail}</p>
                    </div>
                  `).join("")}
                </div>
              </div>
            </div>

            <!-- Right Column: Static Contact Form -->
            <div class="rounded-3xl bg-[#11141b] border border-white/[0.08] p-6 sm:p-7 h-fit">
              <h2 class="text-lg font-semibold text-white mb-2">Get in Touch</h2>
              <p class="text-xs text-gray-400 mb-5">Static contact form (opens mail client or confirms locally without a backend).</p>
              <form id="contact-form" class="space-y-4">
                <div>
                  <label for="c-name" class="block text-xs font-mono text-gray-400 mb-1.5">Name</label>
                  <input id="c-name" type="text" required placeholder="Your name" class="w-full px-3.5 py-2.5 rounded-xl bg-[#0a0c10] border border-white/10 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-sky-400" />
                </div>
                <div>
                  <label for="c-email" class="block text-xs font-mono text-gray-400 mb-1.5">Email</label>
                  <input id="c-email" type="email" required placeholder="you@domain.com" class="w-full px-3.5 py-2.5 rounded-xl bg-[#0a0c10] border border-white/10 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-sky-400" />
                </div>
                <div>
                  <label for="c-msg" class="block text-xs font-mono text-gray-400 mb-1.5">Message</label>
                  <textarea id="c-msg" rows="4" required placeholder="Let's talk about a project or role..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#0a0c10] border border-white/10 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-sky-400 resize-none"></textarea>
                </div>
                <button type="submit" class="w-full py-2.5 rounded-xl bg-white text-slate-950 hover:bg-gray-200 font-semibold text-sm transition-colors">
                  Send Message
                </button>
              </form>
            </div>
          </div>
        </section>
      `;

      document.getElementById("copy-email-btn").addEventListener("click", () => {
        const email = "shannonderek56@gmail.com";
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(email).then(() => showToast("Email copied: " + email)).catch(() => fallbackCopy(email));
        } else {
          fallbackCopy(email);
        }
      });

      document.getElementById("contact-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const name = document.getElementById("c-name").value.trim();
        const email = document.getElementById("c-email").value.trim();
        const msg = document.getElementById("c-msg").value.trim();
        if (!name || !email || !msg) return;
        showToast("Message prepared for " + name + "!");
        e.target.reset();
      });
    }

    function fallbackCopy(text) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        showToast("Email copied: " + text);
      } catch (err) {
        showToast("Copy email: " + text);
      }
      document.body.removeChild(ta);
    }

    // =========================================================================
    // 5. GLOBAL EVENT BINDINGS & INIT
    // =========================================================================
    document.querySelectorAll(".nav-link").forEach(btn => {
      btn.addEventListener("click", () => {
        const r = btn.getAttribute("data-route");
        navigate(r);
      });
    });

    const lightboxModal = document.getElementById("lightbox-modal");
    document.getElementById("lightbox-close").addEventListener("click", () => {
      lightboxModal.classList.add("hidden");
      lightboxModal.classList.remove("flex");
    });
    lightboxModal.addEventListener("click", (e) => {
      if (e.target === lightboxModal) {
        lightboxModal.classList.add("hidden");
        lightboxModal.classList.remove("flex");
      }
    });

    window.addEventListener("hashchange", syncRouteFromHash);

    async function loadProjects() {
      try {
        const res = await fetch("./data/projects.json");
        if (!res.ok) throw new Error("HTTP " + res.status);
        PROJECTS_DATA = await res.json();
      } catch (err) {
        console.error("Failed to load projects.json:", err);
        PROJECTS_DATA = [];
        showToast("Could not load data/projects.json (serve via HTTP/Nginx)");
      }
    }

    window.addEventListener("DOMContentLoaded", async () => {
      splashTimeout = setTimeout(dismissSplash, 2100);
      await loadProjects();
      syncRouteFromHash();
    });
