/* =========================================================
   CYBERPUNK 2077 // MOTOR INTERATIVO (cyberpunk.js)
   ========================================================= */

// ── 1. SINTETIZADOR DE ÁUDIO (Web Audio API) ──
const CyberAudio = (() => {
  let ctx = null;
  let enabled = true;

  const init = () => {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx?.state === 'suspended') ctx.resume();
  };

  window.addEventListener('click', init, { once: true });
  window.addEventListener('keydown', init, { once: true });

  const tone = (freq, type, dur, vol = 0.08) => {
    if (!enabled) return;
    init();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {}
  };

  return {
    toggleSound: () => (enabled = !enabled),
    hover: () => tone(1200, 'sine', 0.04, 0.03),
    click: () => tone(850, 'triangle', 0.08, 0.09),
    blip: () => tone(1800, 'sine', 0.06, 0.05),
    warning: () => tone(140, 'sawtooth', 0.25, 0.12),
    success: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => setTimeout(() => tone(f, 'sine', 0.18, 0.09), i * 75)),
    glitch: () => {
      if (!enabled) return;
      init();
      if (!ctx) return;
      try {
        const buf = ctx.createBuffer(1, ctx.sampleRate * 0.08, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        const gain = ctx.createGain();
        src.buffer = buf;
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start();
      } catch {}
    }
  };
})();

// ── 2. CURSOR PERSONALIZADO & SONS DE INTERAÇÃO ──
(() => {
  const cursor = document.getElementById('cyber-cursor');
  if (!cursor) return;

  let mx = window.innerWidth / 2, my = window.innerHeight / 2, cx = mx, cy = my;
  window.addEventListener('mousemove', (e) => { mx = e.clientX; my = e.clientY; });

  const loop = () => {
    cx += (mx - cx) * 0.35;
    cy += (my - cy) * 0.35;
    cursor.style.left = `${cx}px`;
    cursor.style.top = `${cy}px`;
    requestAnimationFrame(loop);
  };
  loop();

  const targets = 'a, button, input, textarea, select, .term-btn-chip, .cyberware-card, .gig-card';
  document.addEventListener('mouseover', (e) => {
    if (e.target.closest(targets)) { cursor.classList.add('hovering'); CyberAudio.hover(); }
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target.closest(targets)) cursor.classList.remove('hovering');
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest(targets)) CyberAudio.click();
  });
})();

// ── 3. CANVAS DE FUNDO (CHUVA DIGITAL + PARTÍCULAS) ──
(() => {
  const canvas = document.getElementById('cyber-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const chars = '01アイウエオカキクケコサシスセソタチツテトナニヌネノ';
  let W, H, drops = [], particles = [];

  const resize = () => {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
    drops = Array.from({ length: Math.floor(W / 28) }, () => Math.floor(Math.random() * -50));
    particles = Array.from({ length: Math.min(Math.floor(W / 24), 55) }, () => ({
      x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.8 + 0.6,
      vx: (Math.random() - 0.5) * 0.4, vy: -Math.random() * 0.8 - 0.2,
      color: Math.random() < 0.6 ? '0, 240, 255' : '252, 238, 10',
      alpha: Math.random() * 0.6 + 0.2
    }));
  };

  const render = () => {
    ctx.clearRect(0, 0, W, H);
    ctx.font = '12px "Share Tech Mono", monospace';

    drops.forEach((y, i) => {
      if (Math.random() < 0.6) {
        ctx.fillStyle = 'rgba(0, 240, 255, 0.12)';
        ctx.fillText(chars[Math.floor(Math.random() * chars.length)], i * 28, y * 20);
      }
      drops[i] = (y * 20 > H && Math.random() > 0.975) ? 0 : y + 1;
    });

    particles.forEach((p, i) => {
      p.x = (p.x + p.vx + W) % W;
      p.y = (p.y + p.vy + H) % H;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
      ctx.shadowBlur = 8;
      ctx.shadowColor = `rgb(${p.color})`;
      ctx.fill();
      ctx.shadowBlur = 0;

      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j];
        const dist = Math.hypot(p.x - b.x, p.y - b.y);
        if (dist < 100) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(0, 240, 255, ${0.1 * (1 - dist / 100)})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    });
    requestAnimationFrame(render);
  };

  window.addEventListener('resize', resize);
  resize();
  render();
})();

// ── 4. CONTROLES HUD (ÁUDIO, RELÓGIO E MENU MOBILE) ──
(() => {
  const soundBtn = document.getElementById('toggle-sound');
  soundBtn?.addEventListener('click', () => {
    const active = CyberAudio.toggleSound();
    soundBtn.classList.toggle('active', active);
    soundBtn.textContent = active ? '🔊 SFX: ON' : '🔇 SFX: OFF';
    if (active) CyberAudio.blip();
  });

  const clockEl = document.getElementById('hud-time');
  const updateClock = () => {
    if (!clockEl) return;
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    clockEl.textContent = `2077.10.31 // ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  };
  setInterval(updateClock, 1000);
  updateClock();

  const burger = document.getElementById('cyber-burger');
  const drawer = document.getElementById('cyber-mobile-drawer');
  if (burger && drawer) {
    burger.addEventListener('click', () => {
      burger.classList.toggle('open');
      drawer.classList.toggle('open');
    });
    drawer.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        burger.classList.remove('open');
        drawer.classList.remove('open');
      });
    });
  }
})();

// ── 5. ANIMAÇÃO DAS BARRAS DE HABILIDADE AO ROLAR ──
(() => {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.width = `${entry.target.dataset.width || 85}%`;
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  document.querySelectorAll('.cyberware-gauge-bar, .meter-fill').forEach(bar => observer.observe(bar));
})();

// ── 6. FILTRO DE PROJETOS ──
(() => {
  const btns = document.querySelectorAll('.cyber-filter-btn');
  const cards = document.querySelectorAll('.gig-card');

  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      btns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;

      cards.forEach(card => {
        const match = filter === 'all' || (card.dataset.category || '').includes(filter);
        card.style.display = match ? 'flex' : 'none';
        card.style.opacity = match ? '1' : '0';
      });
    });
  });
})();

// ── 7. TERMINAL INTERATIVO (CYBERDECK CLI) ──
(() => {
  const input = document.getElementById('term-cmd-input');
  const output = document.getElementById('term-output');
  if (!input || !output) return;

  const COMMANDS = {
    help: `[COMANDOS DISPONÍVEIS // TECH-DECK]
  <span class="yellow">skills</span>   - Lista ferramentas e competências
  <span class="yellow">projects</span> - Exibe projetos em destaque
  <span class="yellow">about</span>    - Perfil profissional de Vinicius Albino
  <span class="yellow">contact</span>  - Exibe canais de contato
  <span class="yellow">relic</span>    - Diagnóstico do biochip
  <span class="yellow">clear</span>    - Limpa o terminal`,

    skills: `[HABILIDADES & COMPETÊNCIAS]
  • <span class="cyan">Power BI & Análise de Dados:</span> Dashboards dinâmicos e DAX [95%]
  • <span class="cyan">Power Apps & Power Fx:</span> Aplicativos corporativos low-code [92%]
  • <span class="cyan">SQL & Modelagem:</span> Consultas relacionais e integridade [93%]
  • <span class="cyan">Python (Fundamentos):</span> Lógica e scripts de automação [86%]
  • <span class="cyan">SharePoint, Lists & Excel:</span> Ecossistema Microsoft 365 [94%]
  • <span class="cyan">Suporte TI & Gestão Ágil:</span> Help Desk, Git/GitHub, Scrum e Trello [92%]`,

    projects: `[PROJETOS EM DESTAQUE]
  1. <span class="yellow">FleetMonitor — Gestão Inteligente de Frotas</span> (Scrum Master & DBA)
     Plataforma web com dashboards e IA para gestão de frotas.
     GitHub: <span class="cyan">github.com/RafaelAlbuquerque44/fleetmonitor/tree/feat/stack</span>
  2. <span class="yellow">CaféDB — Catálogo Colaborativo de Cafés</span> <span class="magenta">[EM DESENVOLVIMENTO]</span>
     Plataforma estilo IMDb para cafés com React, TypeScript, FastAPI e SQL.`,

    about: `[DOSSIÊ: VINICIUS ALBINO]
  Perfil: Análise de Dados, Power Platform & TI
  Localização: Araras - SP, Brasil
  E-mail: viniciusalbino26@gmail.com
  GitHub: github.com/Vinas86
  LinkedIn: linkedin.com/in/vinicius-albino-06b497209/`,

    contact: () => {
      document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
      return '<span class="green">Abrindo canal de contato...</span><br>' +
        'E-mail: <span class="yellow">viniciusalbino26@gmail.com</span><br>' +
        'LinkedIn: <span class="cyan">linkedin.com/in/vinicius-albino-06b497209/</span><br>' +
        'GitHub: <span class="cyan">github.com/Vinas86</span>';
    },

    relic: `<span class="magenta">⚠️ RELIC WARNING:</span> "Wake up, samurai. Temos dashboards e automações para entregar."`,
    clear: () => { output.innerHTML = ''; return ''; }
  };

  // Aliases
  COMMANDS.stack = () => COMMANDS.skills;
  COMMANDS.gigs = () => COMMANDS.projects;

  const escapeHtml = (str) => {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  };

  const runCmd = (raw) => {
    const cmd = raw.trim().toLowerCase();
    CyberAudio.blip();
    output.insertAdjacentHTML('beforeend', `<div><span class="cyan">guest@netrunner:~$</span> <span class="yellow">${escapeHtml(raw)}</span></div>`);
    if (!cmd) return;

    const action = COMMANDS[cmd];
    if (action) {
      const res = typeof action === 'function' ? action() : action;
      if (res) output.insertAdjacentHTML('beforeend', `<div>${res}</div>`);
    } else {
      CyberAudio.warning();
      output.insertAdjacentHTML('beforeend', `<div><span class="magenta">Comando não reconhecido: '${escapeHtml(cmd)}'. Digite <span class="yellow">help</span>.</span></div>`);
    }
    output.scrollTop = output.scrollHeight;
  };

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { runCmd(input.value); input.value = ''; }
  });
  document.querySelectorAll('.term-btn-chip').forEach(btn => {
    btn.addEventListener('click', () => btn.dataset.cmd && runCmd(btn.dataset.cmd));
  });
})();

// ── 8. ENVIO REAL DO FORMULÁRIO DE CONTATO (FORMSUBMIT) ──
(() => {
  const form = document.getElementById('holocall-form');
  const btn = document.getElementById('holocall-submit');
  if (!form || !btn) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    CyberAudio.blip();

    const originalText = btn.innerHTML;
    btn.innerHTML = '<span>TRANSMITINDO DADOS...</span>';
    btn.disabled = true;

    const payload = {
      name: document.getElementById('contact-name')?.value || '',
      email: document.getElementById('contact-email')?.value || '',
      subject: document.getElementById('contact-type')?.value || 'Contato Portfólio',
      message: document.getElementById('contact-msg')?.value || '',
      _subject: `[Portfólio] Mensagem de ${document.getElementById('contact-name')?.value || 'Visitante'}`,
      _template: 'table',
      _captcha: 'false'
    };

    try {
      const res = await fetch('https://formsubmit.co/ajax/viniciusalbino26@gmail.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || (!data.success && !data.message)) throw new Error('Falha no envio');

      CyberAudio.success();
      btn.innerHTML = '<span>✅ MENSAGEM ENTREGUE NO E-MAIL!</span>';
      btn.style.background = 'var(--cp-green)';
      btn.style.color = '#000';
      form.reset();
    } catch {
      CyberAudio.warning();
      btn.innerHTML = '<span>⚠️ ABRINDO CLIENTE DE E-MAIL...</span>';
      btn.style.background = 'var(--cp-magenta)';
      btn.style.color = '#fff';
      const mailto = `mailto:viniciusalbino26@gmail.com?subject=${encodeURIComponent(payload.subject)}&body=${encodeURIComponent(`Nome: ${payload.name}\nEmail: ${payload.email}\n\n${payload.message}`)}`;
      setTimeout(() => { window.location.href = mailto; }, 1200);
    } finally {
      setTimeout(() => {
        btn.innerHTML = originalText;
        btn.style.background = '';
        btn.style.color = '';
        btn.disabled = false;
      }, 5000);
    }
  });
})();
