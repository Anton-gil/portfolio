// The editor at /admin. All text goes in through textContent, never innerHTML
// (the one exception is skill icons, which come from our own icon table, never from what was typed).
import { KNOWN_SKILLS, skillIcon } from '../lib/skill-icons';

interface Project {
  id: string;
  title: string;
  tagline: string;
  description: string;
  tags: string[];
  year: number | null;
  link: string | null;
  repo: string | null;
  image: string | null;
  color: string;
  hidden: boolean;
}

interface Post {
  id: string;
  url: string;
  text: string;
  images: string[];
  likes: number;
  comments: number;
  posted_at: string;
}

interface SkillGroup {
  group: string;
  color: string;
  items: string[];
}

interface Token {
  id: string;
  name: string;
  scopes: string[];
  created_at: string;
  last_used_at: string | null;
}

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (name === 'class') node.className = value;
    else node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}

function button(label: string, onClick: () => void, describe = '') {
  const node = el('button', { class: 'btn small', type: 'button' }, label);
  if (describe) node.setAttribute('aria-label', describe);
  node.addEventListener('click', onClick);
  return node;
}

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

let toastTimer = 0;
function toast(message: string, bad = false) {
  const node = $('#toast');
  node.textContent = message;
  node.classList.toggle('bad', bad);
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (node.textContent = ''), 4000);
}

async function api<T = Record<string, unknown>>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    location.href = '/admin/login';
    throw new Error('You were signed out');
  }
  if (!res.ok) throw new Error(data.error || `That didn't work (${res.status})`);
  return data as T;
}

/** Runs a change and reports the result in the toast. Returns whether it worked. */
async function attempt(change: () => Promise<unknown>, done: string): Promise<boolean> {
  try {
    await change();
    toast(done);
    return true;
  } catch (err) {
    toast((err as Error).message, true);
    return false;
  }
}

// Tabs
const tabs = [...document.querySelectorAll<HTMLElement>('[data-tab]')];
for (const tab of tabs) {
  tab.addEventListener('click', () => {
    for (const other of tabs) {
      other.setAttribute('aria-current', String(other === tab));
      $(`#tab-${other.dataset.tab}`).hidden = other !== tab;
    }
  });
}

$('#logout').addEventListener('click', async () => {
  await fetch('/api/admin/logout', { method: 'POST' }).catch(() => {});
  location.href = '/admin/login';
});

// Projects
let projects: Project[] = [];
let editing: string | null = null;

const editor = $<HTMLDialogElement>('#editor');
const form = $<HTMLFormElement>('#project-form');
const formError = $('#form-error');
const field = <T extends HTMLElement = HTMLInputElement>(name: string) => form.elements.namedItem(name) as unknown as T;

async function loadProjects() {
  projects = (await api<{ projects: Project[] }>('/api/projects?all=1')).projects;
  renderProjects();
}

function renderProjects() {
  const list = $('#projects');
  if (!projects.length) {
    list.replaceChildren(el('li', { class: 'empty' }, 'Add your first project to see it on the site.'));
    return;
  }
  list.replaceChildren(
    ...projects.map((project, i) => {
      const cube = el('span', { class: 'cube' });
      cube.style.background = project.color;
      const info = el('div', { class: 'info' }, el('strong', {}, project.title), el('span', {}, project.tagline || 'No tagline yet'));
      if (project.hidden) info.append(el('em', {}, 'Hidden'));
      const acts = el('div', { class: 'acts' });
      if (i > 0) acts.append(button('Up', () => move(i, -1), `Move ${project.title} up`));
      if (i < projects.length - 1) acts.append(button('Down', () => move(i, 1), `Move ${project.title} down`));
      acts.append(
        button('Edit', () => openEditor(project), `Edit ${project.title}`),
        button('Delete', () => removeProject(project), `Delete ${project.title}`),
      );
      return el('li', { class: 'item' }, cube, info, acts);
    }),
  );
}

async function move(index: number, by: number) {
  const other = index + by;
  [projects[index], projects[other]] = [projects[other], projects[index]];
  renderProjects();
  const ok = await attempt(() => api('/api/projects/reorder', 'POST', { ids: projects.map((p) => p.id) }), 'Order saved');
  if (!ok) await loadProjects();
}

async function removeProject(project: Project) {
  if (!confirm(`Delete "${project.title}"? This can't be undone.`)) return;
  if (await attempt(() => api(`/api/projects/${project.id}`, 'DELETE'), 'Project deleted')) await loadProjects();
}

function openEditor(project?: Project) {
  editing = project?.id ?? null;
  form.reset();
  formError.textContent = '';
  $('#editor-title').textContent = project ? 'Edit project' : 'Add project';
  if (project) {
    field('title').value = project.title;
    field('tagline').value = project.tagline;
    field<HTMLTextAreaElement>('description').value = project.description;
    field('tags').value = project.tags.join(', ');
    field('year').value = project.year ? String(project.year) : '';
    field('color').value = project.color;
    field('link').value = project.link ?? '';
    field('repo').value = project.repo ?? '';
    field('image').value = project.image ?? '';
    field('hidden').checked = project.hidden;
  }
  editor.showModal();
}

$('#add-project').addEventListener('click', () => openEditor());
$('#cancel-edit').addEventListener('click', () => editor.close());

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  formError.textContent = '';
  const body = {
    title: field('title').value,
    tagline: field('tagline').value,
    description: field<HTMLTextAreaElement>('description').value,
    tags: field('tags').value,
    year: field('year').value || null,
    color: field('color').value,
    link: field('link').value || null,
    repo: field('repo').value || null,
    image: field('image').value || null,
    hidden: field('hidden').checked,
  };
  try {
    if (editing) await api(`/api/projects/${editing}`, 'PATCH', body);
    else await api('/api/projects', 'POST', body);
    editor.close();
    toast('Project saved');
    await loadProjects();
  } catch (err) {
    // The toast sits behind the dialog, so errors show inside the form.
    formError.textContent = (err as Error).message;
  }
});

const fileInput = $<HTMLInputElement>('#image-file');
fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  formError.textContent = '';
  try {
    const res = await fetch('/api/upload', { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Couldn't upload that image");
    field('image').value = data.url;
  } catch (err) {
    formError.textContent = (err as Error).message;
  }
  fileInput.value = '';
});

// Posts
const postForm = $<HTMLFormElement>('#post-form');
const postState = $('#post-state');
let postUrls: string[] = [];

async function loadPosts() {
  const { posts } = await api<{ posts: Post[] }>('/api/posts?limit=50');
  postUrls = posts.map((post) => post.url);
  const list = $('#posts');
  if (!posts.length) {
    list.replaceChildren(el('li', { class: 'empty' }, 'No posts yet. Paste a LinkedIn post link above to add one.'));
    return;
  }
  list.replaceChildren(
    ...posts.map((post) => {
      const text = post.text.length > 140 ? `${post.text.slice(0, 140)}…` : post.text;
      const link = el('a', { href: post.url, target: '_blank', rel: 'noopener noreferrer' }, 'Open post');
      const photos = post.images.length === 1 ? '1 photo' : `${post.images.length} photos`;
      const counts = el('em', {}, `${photos} · ${post.likes} reactions · ${post.comments} comments`);
      const info = el('div', { class: 'info' }, el('strong', {}, day(post.posted_at)), el('span', {}, text || '(photos only)'), counts, link);
      const thumb = post.images[0] ? el('img', { class: 'thumb', src: post.images[0], alt: '' }) : el('span', { class: 'thumb' });
      const remove = button('Delete', async () => {
        if (!confirm("Delete this post from the site? This can't be undone.")) return;
        if (await attempt(() => api(`/api/posts/${post.id}`, 'DELETE'), 'Post deleted')) await loadPosts();
      });
      return el('li', { class: 'item' }, thumb, info, el('div', { class: 'acts' }, remove));
    }),
  );
}

/** Imports links one at a time, so a slow or failing post doesn't hold up the rest. Returns the ones that failed. */
async function importPosts(urls: string[], verb: string): Promise<string[]> {
  const buttons = [...postForm.querySelectorAll('button')];
  buttons.forEach((b) => (b.disabled = true));
  const failed: string[] = [];
  const reasons: string[] = [];
  for (const [i, url] of urls.entries()) {
    postState.textContent = `${verb} ${i + 1} of ${urls.length}…`;
    try {
      await api('/api/posts/import', 'POST', { url });
    } catch (err) {
      failed.push(url);
      reasons.push(`${url}\n${(err as Error).message}`);
    }
  }
  buttons.forEach((b) => (b.disabled = false));
  const done = urls.length - failed.length;
  postState.classList.toggle('dirty', failed.length > 0);
  postState.textContent = failed.length
    ? `${done} of ${urls.length} worked. These didn't:\n\n${reasons.join('\n\n')}`
    : `Done: ${done} ${done === 1 ? 'post' : 'posts'}.`;
  await loadPosts();
  return failed;
}

postForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const field = postForm.elements.namedItem('urls') as HTMLTextAreaElement;
  const urls = [...new Set(field.value.split(/\s+/).filter((word) => /^https?:\/\//.test(word)))];
  if (!urls.length) return toast('Paste at least one link', true);
  const failed = await importPosts(urls, 'Importing');
  // Leave only the links that failed, so they can be fixed and tried again.
  field.value = failed.join('\n');
});

$('#refresh-posts').addEventListener('click', () => {
  if (postUrls.length) void importPosts(postUrls, 'Refreshing');
});

// Default panorama
const savePanorama = $<HTMLButtonElement>('#save-panorama');
const panoramaState = $('#panorama-state');
const panoramaChoice = () => document.querySelector<HTMLInputElement>('input[name="default-panorama"]:checked')?.value;
let savedPanorama = '';

async function loadPanorama() {
  const { default: current } = await api<{ default: string }>('/api/panorama');
  savedPanorama = current;
  for (const input of document.querySelectorAll<HTMLInputElement>('input[name="default-panorama"]')) input.checked = input.value === current;
  savePanorama.disabled = true;
  panoramaState.textContent = '';
}

document.querySelector('.pano-grid')?.addEventListener('change', () => {
  const changed = panoramaChoice() !== savedPanorama;
  savePanorama.disabled = !changed;
  panoramaState.textContent = changed ? 'Not saved yet' : '';
});

savePanorama.addEventListener('click', async () => {
  const choice = panoramaChoice();
  if (!choice) return;
  if (await attempt(() => api('/api/panorama', 'PUT', { default: choice }), 'Default panorama saved')) await loadPanorama();
});

// Skills
let groups: SkillGroup[] = [];
let dirty = false;
const groupsNode = $('#skill-groups');
const saveSkillsButton = $<HTMLButtonElement>('#save-skills');
const skillsState = $('#skills-state');
const groupColours = ['#ffc93c', '#ff6a3d', '#b98bff', '#3ff0c4', '#6fd8ff', '#8fe36a', '#ff7ab6', '#f4f1ea'];

$('#known-skills').replaceChildren(...KNOWN_SKILLS.map((name) => el('option', { value: name })));

function markDirty(on = true) {
  dirty = on;
  saveSkillsButton.disabled = !on;
  skillsState.textContent = on ? 'Unsaved changes' : '';
  skillsState.classList.toggle('dirty', on);
}

addEventListener('beforeunload', (event) => {
  if (dirty) event.preventDefault();
});

async function loadSkills() {
  groups = (await api<{ groups: SkillGroup[] }>(`/api/skills?fresh=${Date.now()}`)).groups;
  renderSkills();
}

function chip(name: string, group: SkillGroup, onRemove: () => void) {
  const icon = skillIcon(name, group.color);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  if (!icon.filled) svg.classList.add('line');
  svg.style.setProperty('--c', icon.color);
  svg.innerHTML = icon.svg;
  const remove = el('button', { type: 'button', 'aria-label': `Remove ${name}`, title: `Remove ${name}` }, '×');
  remove.addEventListener('click', onRemove);
  return el('li', { class: 'chip' }, svg, el('span', {}, name), remove);
}

/** Re-draws every group. `focusGroup` puts the cursor back in that group's add box. */
function renderSkills(focusGroup = -1) {
  groupsNode.replaceChildren(
    ...groups.map((group, index) => {
      const card = el('div', { class: 'sgroup' });
      card.style.setProperty('--g', group.color);

      const colour = el('input', { type: 'color', value: group.color, 'aria-label': `Colour for ${group.group}` });
      colour.addEventListener('input', () => {
        group.color = colour.value;
        card.style.setProperty('--g', group.color);
        markDirty();
      });
      // Line icons follow the group colour, so redraw them once the picker closes.
      colour.addEventListener('change', () => renderSkills());
      const name = el('input', { class: 'sgroup-name', value: group.group, maxlength: '30', 'aria-label': 'Group name' });
      name.addEventListener('input', () => {
        group.group = name.value;
        markDirty();
      });
      const count = el('span', { class: 'count' }, `${group.items.length} ${group.items.length === 1 ? 'skill' : 'skills'}`);
      const up = button('↑', () => moveGroup(index, -1), `Move ${group.group} up`);
      const down = button('↓', () => moveGroup(index, 1), `Move ${group.group} down`);
      up.disabled = index === 0;
      down.disabled = index === groups.length - 1;
      const remove = button(
        'Remove group',
        () => {
          if (group.items.length && !confirm(`Remove "${group.group}" and its ${group.items.length} skills?`)) return;
          groups.splice(index, 1);
          markDirty();
          renderSkills();
        },
        `Remove the ${group.group} group`,
      );

      const chips = el('ul', { class: 'chips' });
      chips.append(
        ...(group.items.length
          ? group.items.map((item, i) =>
              chip(item, group, () => {
                group.items.splice(i, 1);
                markDirty();
                renderSkills();
              }),
            )
          : [el('li', { class: 'empty' }, 'No skills yet. Add one below.')]),
      );

      const input = el('input', {
        list: 'known-skills',
        maxlength: '32',
        placeholder: 'Add a skill, for example Docker',
        'aria-label': `Add a skill to ${group.group}`,
      });
      const add = el('form', { class: 'add-skill' }, input, el('button', { class: 'btn small', type: 'submit' }, 'Add'));
      add.addEventListener('submit', (event) => {
        event.preventDefault();
        // Commas add several at once: "Docker, Redis".
        const typed = input.value.split(',').map((s) => s.trim()).filter(Boolean);
        const have = new Set(groups.flatMap((g) => g.items.map((s) => s.toLowerCase())));
        const added: string[] = [];
        for (const skill of typed) {
          if (have.has(skill.toLowerCase())) continue;
          have.add(skill.toLowerCase());
          added.push(skill.slice(0, 32));
        }
        if (!added.length) {
          toast(typed.length ? 'That skill is already in the list' : 'Type a skill first', true);
          return;
        }
        group.items.push(...added);
        markDirty();
        renderSkills(index);
      });

      card.append(el('div', { class: 'sgroup-head' }, colour, name, count, up, down, remove), chips, add);
      if (index === focusGroup) requestAnimationFrame(() => input.focus());
      return card;
    }),
  );
  if (!groups.length) groupsNode.append(el('p', { class: 'empty' }, 'No groups. Press "Add group" to start one.'));
}

function moveGroup(index: number, by: number) {
  const [group] = groups.splice(index, 1);
  groups.splice(index + by, 0, group);
  markDirty();
  renderSkills();
}

$('#add-group').addEventListener('click', () => {
  let n = groups.length + 1;
  while (groups.some((g) => g.group === `New group ${n}`)) n++;
  groups.push({ group: `New group ${n}`, color: groupColours[groups.length % groupColours.length], items: [] });
  markDirty();
  renderSkills(groups.length - 1);
});

saveSkillsButton.addEventListener('click', async () => {
  const saved = await attempt(async () => {
    groups = (await api<{ groups: SkillGroup[] }>('/api/skills', 'PUT', { groups })).groups;
  }, 'Skills saved');
  if (saved) {
    markDirty(false);
    renderSkills();
  }
});

// Tokens
const tokenForm = $<HTMLFormElement>('#token-form');
const scopeNames: Record<string, string> = {
  'posts:write': 'posts',
  'projects:write': 'projects',
  'read:all': 'read hidden',
  'skills:write': 'skills',
};

async function loadTokens() {
  const { tokens } = await api<{ tokens: Token[] }>('/api/admin/tokens');
  const list = $('#tokens');
  if (!tokens.length) {
    list.replaceChildren(el('li', { class: 'empty' }, 'No tokens yet.'));
    return;
  }
  list.replaceChildren(
    ...tokens.map((token) => {
      const used = token.last_used_at ? `last used ${day(token.last_used_at)}` : 'never used';
      const detail = `${token.scopes.map((s) => scopeNames[s] ?? s).join(', ')} · made ${day(token.created_at)} · ${used}`;
      const info = el('div', { class: 'info' }, el('strong', {}, token.name), el('span', {}, detail));
      const revoke = button(
        'Revoke',
        async () => {
          if (!confirm(`Revoke "${token.name}"? Anything using it will stop working.`)) return;
          if (await attempt(() => api(`/api/admin/tokens/${token.id}`, 'DELETE'), 'Token revoked')) await loadTokens();
        },
        `Revoke ${token.name}`,
      );
      return el('li', { class: 'item' }, info, el('div', { class: 'acts' }, revoke));
    }),
  );
}

tokenForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const values = new FormData(tokenForm);
  try {
    const made = await api<{ token: string }>('/api/admin/tokens', 'POST', {
      name: values.get('name'),
      scopes: values.getAll('scopes'),
    });
    $<HTMLInputElement>('#fresh-token').value = made.token;
    $('#fresh').hidden = false;
    tokenForm.reset();
    await loadTokens();
  } catch (err) {
    toast((err as Error).message, true);
  }
});

$('#copy-token').addEventListener('click', async () => {
  const input = $<HTMLInputElement>('#fresh-token');
  try {
    await navigator.clipboard.writeText(input.value);
    toast('Token copied');
  } catch {
    input.select();
    toast('Select the token and copy it', true);
  }
});

const site = location.origin;
$('#api-ref').textContent = `# Import a public LinkedIn post: text, photos, date, likes and comments (or refresh it)
curl -X POST ${site}/api/posts/import \\
  -H "Authorization: Bearer YOUR_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"url":"https://www.linkedin.com/posts/..."}'

# Or add a post by hand (or update the one with the same url)
curl -X POST ${site}/api/posts \\
  -H "Authorization: Bearer YOUR_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"url":"https://www.linkedin.com/posts/...","text":"Post text","images":[],"posted_at":"2026-11-15"}'

# Add a project
curl -X POST ${site}/api/projects \\
  -H "Authorization: Bearer YOUR_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"title":"New project","tagline":"One line","tags":["Python"],"year":2026}'

# Change or remove a project
curl -X PATCH  ${site}/api/projects/PROJECT_ID -H "Authorization: Bearer YOUR_TOKEN" \\
  -H "Content-Type: application/json" -d '{"hidden":true}'
curl -X DELETE ${site}/api/projects/PROJECT_ID -H "Authorization: Bearer YOUR_TOKEN"

# Replace the skills (needs a token with the skills permission)
curl -X PUT ${site}/api/skills -H "Authorization: Bearer YOUR_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"groups":[{"group":"Languages","color":"#ffc93c","items":["Python","Go"]}]}'

# Upload an image, then use the returned url as a project's "image"
curl -X POST ${site}/api/upload -H "Authorization: Bearer YOUR_TOKEN" \\
  -H "Content-Type: image/png" --data-binary @shot.png

# Anyone can read
curl ${site}/api/projects
curl ${site}/api/posts
curl ${site}/api/skills`;

Promise.all([loadProjects(), loadSkills(), loadPosts(), loadPanorama(), loadTokens()]).catch((err) => toast((err as Error).message, true));
