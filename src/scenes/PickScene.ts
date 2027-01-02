import * as Phaser from 'phaser';
import { HAIR_STYLES, PALETTES, type Character } from '../data/characters';
import { figurePixels } from '../rules/figurePixels';
import { checkName } from '../rules/names';
import { loadLook, loadSide, saveLook, saveSide } from '../rules/storage';
import { HELP, STREET_FINDS } from '../data/help';
import { css, paint } from './figure';
import { itemTexture } from './itemTexture';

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
      <canvas width="24" height="32" aria-label="Your character"></canvas>
      <button type="button" id="help-open">❓ Anleitung / How to play</button>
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
      <button type="submit" id="start">Los geht's / Start</button>
      <div id="help" role="dialog" aria-label="How to play" hidden>
        ${HELP.map(({ title, lines }) => `<h2>${title}</h2><ul>${lines.map((l) => `<li>${l}</li>`).join('')}</ul>`).join('')}
        <h2>Found in the streets</h2>
        ${STREET_FINDS.map((f) => `<p class="find"><img alt="" src="${this.icon(f.kind)}" /><span><b>${f.name}</b><br />${f.line}</span></p>`).join('')}
        <button type="button" id="help-close">Zurück / Back</button>
      </div>`;
    document.body.append(form);

    const name = form.querySelector('input')!;
    const error = form.querySelector('.error')!;
    const canvas = form.querySelector('canvas')!;
    const help = form.querySelector<HTMLElement>('#help')!;
    name.value = look.name;

    const show = () => {
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const art = figurePixels(look, 'down', 0);
      paint(ctx, art, (canvas.width - art.width) / 2, canvas.height - art.height);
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
      const { hair, part, color } = button.dataset;
      if (button.id === 'help-open' || button.id === 'help-close') {
        help.hidden = button.id === 'help-close';
        help.scrollTop = 0;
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

  /** The game's own picture of an item, for the instructions. */
  private icon(kind: (typeof STREET_FINDS)[number]['kind']) {
    return (this.textures.get(itemTexture(this, kind)).getSourceImage() as HTMLCanvasElement).toDataURL();
  }
}
