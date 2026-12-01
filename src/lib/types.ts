export const SCOPES = ['read:all', 'projects:write', 'posts:write', 'skills:write'] as const;
export type Scope = (typeof SCOPES)[number];

export interface Project {
  id: string;
  slug: string;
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
  sort: number;
  created_at: string;
  updated_at: string;
}

export type ProjectInput = Pick<
  Project,
  'title' | 'tagline' | 'description' | 'tags' | 'year' | 'link' | 'repo' | 'image' | 'color' | 'hidden'
>;

/** Someone else's post that this one reposts, shown in a box under the text like LinkedIn does. */
export interface SharedPost {
  author: string;
  text: string;
}

export interface Post {
  id: string;
  url: string;
  text: string;
  images: string[];
  likes: number;
  comments: number;
  shared: SharedPost | null;
  posted_at: string;
  created_at: string;
}

export type PostInput = Pick<Post, 'url' | 'text' | 'images' | 'likes' | 'comments' | 'shared' | 'posted_at'>;

/** A group of skills in the inventory, like "Languages". Its colour tints the slots and the filter button. */
export interface SkillGroup {
  group: string;
  color: string;
  items: string[];
}

export interface Token {
  id: string;
  name: string;
  hash: string;
  scopes: Scope[];
  created_at: string;
  last_used_at: string | null;
}

export interface Store {
  listProjects(): Promise<Project[]>;
  createProject(input: ProjectInput): Promise<Project>;
  updateProject(id: string, patch: Partial<ProjectInput>): Promise<Project | null>;
  deleteProject(id: string): Promise<boolean>;
  reorderProjects(ids: string[]): Promise<void>;
  listPosts(limit?: number): Promise<Post[]>;
  upsertPost(input: PostInput): Promise<Post>;
  deletePost(id: string): Promise<boolean>;
  listTokens(): Promise<Token[]>;
  createToken(token: Token): Promise<void>;
  findTokenByHash(hash: string): Promise<Token | null>;
  touchToken(id: string): Promise<void>;
  deleteToken(id: string): Promise<boolean>;
  /** Stores an image and returns the URL to load it from. */
  saveUpload(name: string, type: string, bytes: Uint8Array): Promise<string>;
  /** The skill groups set in the editor, or null when none have been saved yet. */
  getSkills(): Promise<SkillGroup[] | null>;
  saveSkills(groups: SkillGroup[]): Promise<void>;
  /** The panorama a visitor sees first when they switch the background to Panorama, set in the editor. */
  getDefaultPanorama(): Promise<string | null>;
  saveDefaultPanorama(id: string): Promise<void>;
}
