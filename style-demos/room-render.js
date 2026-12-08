import { CONTENT } from './room-content.js';

export const RENDERERS = {
  about() {
    const { about } = CONTENT;
    return `
      <div class="item"><h3>${about.name}</h3><small>${about.role}</small></div>
      ${about.lines.map((line) => `<p style="margin-top:10px">${line}</p>`).join('')}
      <div style="margin-top:14px">
        ${about.stats.map((stat) => `
          <div class="stat-row"><span>${stat.label}</span><i class="stat-bar"><b style="width:${stat.value * 10}%"></b></i><em>${stat.value}/10</em></div>
        `).join('')}
      </div>`;
  },
  projects() {
    return `<div class="item-list">${CONTENT.projects.items.map((project) => `
      <div class="item">
        <div class="item-top"><h3>${project.name} <span class="rarity">${project.rarity}</span></h3><small>${project.tag}</small></div>
        <p>${project.desc}</p>
        <div class="tags">${project.stack.map((tag) => `<span>${tag}</span>`).join('')}</div>
      </div>`).join('')}</div>`;
  },
  stack() {
    return `
      <p class="panel-note">${CONTENT.stack.note}</p>
      <div class="stack-grid">${CONTENT.stack.items.map((tech) => `
        <div class="stack-item"><span style="color:${tech.color}">${tech.svg}</span><b>${tech.name}</b></div>
      `).join('')}</div>`;
  },
  awards() {
    return `
      <p class="panel-note">${CONTENT.awards.note}</p>
      <div class="item-list">${CONTENT.awards.items.map((award) => `
        <div class="item">
          <div class="item-top"><h3>${award.name}</h3><small>${award.year}</small></div>
          <p>${award.org} · <span class="rarity">${award.tier}</span></p>
        </div>`).join('')}</div>`;
  },
  resume() {
    const { resume } = CONTENT;
    return `
      <div class="resume-doc">
        <h3>${resume.name}</h3>
        <div class="role">${resume.role}</div>
        <div class="contact">${resume.contact.join(' · ')}</div>
        ${resume.sections.map((section) => `
          <div class="resume-section"><b>${section.heading}</b>${section.body}</div>
        `).join('')}
      </div>`;
  },
  now() {
    return `<div class="item-list">${CONTENT.now.items.map((entry) => `
      <div class="item"><div class="item-top"><h3>${entry.date}</h3></div><p>${entry.text}</p></div>
    `).join('')}</div>`;
  },
  dog() {
    const { dog } = CONTENT;
    return `
      <div class="item"><h3>${dog.name}</h3><small>萨摩耶</small></div>
      ${dog.lines.map((line) => `<p style="margin-top:10px">${line}</p>`).join('')}`;
  },
  photos() {
    return `
      <p class="panel-note">${CONTENT.photos.note}</p>
      <div class="photo-grid">${CONTENT.photos.items.map((photo) => `
        <div class="photo" style="background:${photo.tone}">${photo.title}</div>
      `).join('')}</div>`;
  }
};
