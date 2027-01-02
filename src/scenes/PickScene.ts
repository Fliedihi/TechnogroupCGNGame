import * as Phaser from 'phaser';
import { CHARACTERS, HAIR_STYLES, PALETTES, type Character } from '../data/characters';
import { figurePixels } from '../rules/figurePixels';
import { checkName } from '../rules/names';
import { loadLook, loadSide, saveLook, saveSide } from '../rules/storage';
import { css, paint } from './figure';

const PARTS: Record<keyof typeof PALETTES, string> = {
  skin: 'Haut / Skin', hair: 'Haare / Hair', shirt: 'Shirt', trousers: 'Hose / Trousers', shoes: 'Schuhe / Shoes',
};

/** The character creator is a plain web form, so the phone keyboard and scrolling just work. */
export class PickScene extends Phaser.Scene {
  constructor() {
    super('Pick');
  }

  create() {
    const look: Character = loadLook();
    let side: 'left' | 'right' = loadSide();

    const form = document.createElement('form');
    form.id = 'creator';
    form.noValidate = true;
    form.innerHTML = `
      <h1>One Night in Cologne</h1>
      <canvas width="60" height="32" aria-label="Your character"></canvas>
      <div class="row presets">${CHARACTERS.map((c) => `<button type="button" data-preset="${c.id}">${c.name}</button>`).join('')}</div>
      <label for="name">Name</label>
      <input id="name" maxlength="16" enterkeyhint="done" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Nickname, not your full name" />
      <p class="error" role="alert"></p>
      <div class="row hairstyle">
        <button type="button" data-hair="-1" aria-label="Previous hairstyle">◀</button>
        <span></span>
        <button type="button" data-hair="1" aria-label="Next hairstyle">▶</button>
      </div>
      ${Object.entries(PARTS).map(([part, title]) => `
        <fieldset><legend>${title}</legend><div class="swatches">
          ${PALETTES[part as keyof typeof PALETTES].map((c, i) =>
            `<button type="button" data-part="${part}" data-color="${c}" style="background:${css(c)}" aria-label="${title} ${i + 1}"></button>`).join('')}
        </div></fieldset>`).join('')}
      <div class="row"><span>Joystick</span>
        <button type="button" data-side="left">links / left</button>
        <button type="button" data-side="right">rechts / right</button>
      </div>
      <button type="submit" id="start">Los geht's / Start</button>`;
    document.body.append(form);

    const name = form.querySelector('input')!;
    const error = form.querySelector('.error')!;
    const canvas = form.querySelector('canvas')!;
    name.value = look.name;

    const show = () => {
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      (['down', 'right', 'up'] as const).forEach((view, i) => {
        const art = figurePixels(look, view, 0);
        paint(ctx, art, 2 + i * 20, canvas.height - art.height);
      });
      const hair = HAIR_STYLES.findIndex((s) => s.id === look.hairStyle);
      form.querySelector('.hairstyle span')!.textContent = `${HAIR_STYLES[hair].name}  ${hair + 1}/${HAIR_STYLES.length}`;
      for (const b of form.querySelectorAll<HTMLButtonElement>('[data-part]')) {
        b.setAttribute('aria-pressed', String(look[b.dataset.part as keyof typeof PALETTES] === Number(b.dataset.color)));
      }
      for (const b of form.querySelectorAll<HTMLButtonElement>('[data-side]')) {
        b.setAttribute('aria-pressed', String(b.dataset.side === side));
      }
    };

    form.addEventListener('click', (event) => {
      const button = (event.target as HTMLElement).closest('button');
      if (!button || button.type === 'submit') return;
      const { preset, hair, part, color } = button.dataset;
      if (preset) {
        const chosen = CHARACTERS.find((c) => c.id === preset)!;
        // A name the player typed stays; an empty one or another preset's name follows the preset.
        if (!name.value.trim() || CHARACTERS.some((c) => c.name === name.value)) name.value = chosen.name;
        Object.assign(look, chosen, { id: 'custom' });
      }
      if (hair) {
        const at = HAIR_STYLES.findIndex((s) => s.id === look.hairStyle);
        look.hairStyle = HAIR_STYLES[(at + Number(hair) + HAIR_STYLES.length) % HAIR_STYLES.length].id;
      }
      if (part) look[part as keyof typeof PALETTES] = Number(color);
      if (button.dataset.side) {
        side = button.dataset.side as 'left' | 'right';
        saveSide(side);
      }
      show();
    });
    name.addEventListener('input', () => (error.textContent = ''));
    // Typing must not steer the game, and the keyboard's Go key only closes the keyboard: there is more to pick.
    name.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key !== 'Enter') return;
      e.preventDefault();
      name.blur();
    });
    // iOS can leave the page shifted after the keyboard closes, which would put taps off target.
    name.addEventListener('blur', () => window.scrollTo(0, 0));
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const problem = checkName(name.value);
      if (problem) {
        error.textContent = problem;
        name.scrollIntoView({ block: 'center' });
        return;
      }
      name.blur();
      look.name = name.value.trim();
      saveLook(look);
      this.scene.start('Map', { look });
    });

    this.events.once('shutdown', () => form.remove());
    show();
  }
}
