/* ==========================================================================
   CYBERNET CLIENT-SIDE INTERACTION SCRIPT
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initLoader();
  initCursorOrb();
  initBackgroundCanvas();
  initScrollAnimations();
  initMobileMenu();
});

/* --------------------------------------------------------------------------
   1. FUTURISTIC BOOT LOADER SEQUENCER
   -------------------------------------------------------------------------- */
function initLoader() {
  const loader = document.getElementById('loader');
  const loaderBar = document.querySelector('.loader-bar');
  const logsContainer = document.getElementById('loader-logs');
  
  if (!loader) return;

  const bootLogs = [
    "[OK] BOOT_SYSTEM CONSOLE INITIALIZED",
    "[OK] CONNECTING SECURE GATEWAY ENGINES...",
    "[OK] LOADING CYBER_AESTHETICS FRAMEWORKS...",
    "[OK] FETCHING LOCAL DATA RECORDS...",
    "[OK] MOUNTING PORTABLE DATA STORAGE...",
    "[OK] PARSING PORTFOLIO SYSTEM CONFIGS...",
    "[OK] CURSOR ORBS ONLINE. TRAIL ACTIVE.",
    "[OK] VERIFYING SECURITY PROTOCOLS [SSL/AES-256]...",
    "[OK] DEPLOYMENT STABLE. SYSTEMS ACTIVE."
  ];

  let logIndex = 0;
  let progress = 0;

  // Animate Loader Bar & Logs Sequential Printing
  const logTimer = setInterval(() => {
    if (logIndex < bootLogs.length) {
      const logLine = document.createElement('div');
      logLine.className = 'loader-log-line';
      logLine.textContent = `> ${bootLogs[logIndex]}`;
      logsContainer.appendChild(logLine);
      
      // Keep scrolled to bottom
      logsContainer.scrollTop = logsContainer.scrollHeight;
      logIndex++;
    }
  }, 350);

  const progressTimer = setInterval(() => {
    if (progress < 100) {
      progress += Math.floor(Math.random() * 8) + 4;
      if (progress > 100) progress = 100;
      if (loaderBar) loaderBar.style.width = `${progress}%`;
    } else {
      clearInterval(progressTimer);
      clearInterval(logTimer);
      
      // Finalise logs
      setTimeout(() => {
        loader.classList.add('fade-out');
        // Enable scroll
        document.body.style.overflowY = 'auto';
      }, 600);
    }
  }, 180);
  
  // Disable body scroll during loading
  document.body.style.overflowY = 'hidden';
}

/* --------------------------------------------------------------------------
   2. CURSOR FOLLOW ORB
   -------------------------------------------------------------------------- */
function initCursorOrb() {
  const orb = document.getElementById('cursor-orb');
  if (!orb) return;

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let orbX = mouseX;
  let orbY = mouseY;

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  // Smooth lerp trail
  function animate() {
    const dx = mouseX - orbX;
    const dy = mouseY - orbY;
    
    // Lerp rate (0.05 is highly smooth lag)
    orbX += dx * 0.05;
    orbY += dy * 0.05;
    
    orb.style.left = `${orbX}px`;
    orb.style.top = `${orbY}px`;
    
    requestAnimationFrame(animate);
  }
  
  animate();
}

/* --------------------------------------------------------------------------
   3. TECH GRID GRAPH CANVAS BACKDROP
   -------------------------------------------------------------------------- */
function initBackgroundCanvas() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  // Grid config
  const spacing = 45;
  const nodes = [];
  let mouse = { x: null, y: null, radius: 180 };

  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  window.addEventListener('mouseleave', () => {
    mouse.x = null;
    mouse.y = null;
  });

  // Render Grid Backplane Loop
  function drawBackdrop() {
    ctx.clearRect(0, 0, width, height);

    // Subtle dark technological blueprint grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.015)';
    ctx.lineWidth = 1;

    // Draw horizontal grid lines
    for (let y = 0; y < height; y += spacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Draw vertical grid lines
    for (let x = 0; x < width; x += spacing) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    // Draw interactive neon dots at intersection nodes
    const dotSpacing = spacing;
    for (let x = dotSpacing; x < width; x += dotSpacing) {
      for (let y = dotSpacing; y < height; y += dotSpacing) {
        let alpha = 0.04;
        let radius = 1;
        let color = '139, 92, 246'; // Purple

        if (mouse.x !== null && mouse.y !== null) {
          const dx = mouse.x - x;
          const dy = mouse.y - y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < mouse.radius) {
            // Glow intensity depends on mouse closeness
            const factor = 1 - distance / mouse.radius;
            alpha = 0.04 + factor * 0.45;
            radius = 1 + factor * 1.5;
            color = '0, 255, 102'; // Green
          }
        }

        ctx.fillStyle = `rgba(${color}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();

        // Draw small micro glow rings near cursor
        if (mouse.x !== null && mouse.y !== null) {
          const dx = mouse.x - x;
          const dy = mouse.y - y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < 60) {
            ctx.strokeStyle = `rgba(0, 255, 102, ${(1 - distance/60) * 0.08})`;
            ctx.beginPath();
            ctx.arc(x, y, radius * 3, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
    }

    requestAnimationFrame(drawBackdrop);
  }

  drawBackdrop();
}

/* --------------------------------------------------------------------------
   4. SCROLL INTERSECTION OBSERVER ANIMATION
   -------------------------------------------------------------------------- */
function initScrollAnimations() {
  const revealElements = document.querySelectorAll('.reveal-on-scroll');
  
  if (revealElements.length === 0) return;

  const observerOptions = {
    root: null,
    rootMargin: '0px',
    threshold: 0.12 // Trigger when 12% of element is visible
  };

  const observer = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        // Unobserve once revealed to keep layout performant
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  revealElements.forEach(el => observer.observe(el));

  // Dynamic navbar link highlight on scroll
  const sections = document.querySelectorAll('section');
  const navLinks = document.querySelectorAll('.nav-link');

  window.addEventListener('scroll', () => {
    let currentSectionId = '';
    
    sections.forEach(section => {
      const sectionTop = section.offsetTop;
      const sectionHeight = section.clientHeight;
      if (window.scrollY >= sectionTop - 150) {
        currentSectionId = section.getAttribute('id');
      }
    });

    navLinks.forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === `#${currentSectionId}`) {
        link.classList.add('active');
      }
    });
  });
}

/* --------------------------------------------------------------------------
   5. MOBILE RESPONSIVE HAMBURGER TOGGLE
   -------------------------------------------------------------------------- */
function initMobileMenu() {
  const toggle = document.getElementById('nav-toggle');
  const menu = document.getElementById('nav-menu');
  
  if (!toggle || !menu) return;

  toggle.addEventListener('click', () => {
    toggle.classList.toggle('open');
    menu.classList.toggle('open');
  });

  // Close menu when clicking nav links
  const links = menu.querySelectorAll('.nav-link');
  links.forEach(link => {
    link.addEventListener('click', () => {
      toggle.classList.remove('open');
      menu.classList.remove('open');
    });
  });
}
