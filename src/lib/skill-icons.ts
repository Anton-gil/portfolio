// Which icon a skill gets. Used by the site and by the editor's preview, so both always agree.
// Brands come from Simple Icons, picked by hand: the full set is too big to ship to a Cloudflare Worker.
// To give a new skill its logo, import it below and add it to LOGOS (find its name at simpleicons.org).
import {
  siPython, siJavascript, siOpenjdk, siC, siCplusplus, siPytorch, siTensorflow, siKeras, siScikitlearn, siOpencv,
  siPandas, siNumpy, siJupyter, siFastapi, siFlask, siGit, siLangchain, siFigma, siGooglecolab, siDocker,
  siKubernetes, siReact, siNodedotjs, siTypescript, siGo, siRust, siMongodb, siPostgresql, siMysql, siSqlite, siRedis,
  siHuggingface, siStreamlit, siDjango, siLinux, siUbuntu, siFirebase, siSupabase, siTailwindcss, siHtml5, siCss,
  siKotlin, siSwift, siR, siArduino, siRaspberrypi, siVercel, siGooglecloud, siPostman, siUnity, siBlender, siPlotly,
  siOllama, siAnthropic, siGooglegemini, siNextdotjs, siVite, siExpress, siFlutter, siDart, siPhp, siGithub, siGitlab,
  siNotion, siKaggle, siApachespark, siApachekafka, siApacheairflow, siMlflow, siWeightsandbiases, siPolars, siScipy,
  siSpacy, siGradio, siNeo4j, siElasticsearch, siGraphql, siBootstrap, siSass, siMarkdown, siLatex, siOverleaf,
  siAndroid, siAndroidstudio, siCloudflare, siNetlify, siDigitalocean, siNginx, siGnubash, siJenkins, siGithubactions,
  siTerraform, siAnsible, siSelenium, siPytest, siJest, siSpringboot, siNvidia, siOnnx, siAnaconda, siPrisma, siQt,
  siDotnet, siRuby, siRubyonrails, siVuedotjs, siAngular, siSvelte, siAstro, siElectron, siExpo, siQdrant, siMilvus,
  siOpenaigym, siRay, siDask, siYolo, siRoboflow, siUltralytics, siMediapipe, siGoogleanalytics, siWordpress,
  siShopify, siStripe, siUnrealengine, siGodotengine, siMacos, siApple, siVim, siNeovim, siGooglesheets, siJira,
  siTrello, siDiscord, siSocketdotio, siThreedotjs, siWebgl, siOpengl, siVulkan, siCmake, siBun, siDeno, siPnpm,
  siNpm, siYarn, siWebpack, siBabel, siEslint, siPrettier, siStorybook, siCypress, siMocha,
  siFrappe, siGoogleappsscript, siCloudflareworkers,
} from 'simple-icons';
import type { SimpleIcon } from 'simple-icons';

const LOGOS: SimpleIcon[] = [
  siPython, siJavascript, siOpenjdk, siC, siCplusplus, siPytorch, siTensorflow, siKeras, siScikitlearn, siOpencv,
  siPandas, siNumpy, siJupyter, siFastapi, siFlask, siGit, siLangchain, siFigma, siGooglecolab, siDocker,
  siKubernetes, siReact, siNodedotjs, siTypescript, siGo, siRust, siMongodb, siPostgresql, siMysql, siSqlite, siRedis,
  siHuggingface, siStreamlit, siDjango, siLinux, siUbuntu, siFirebase, siSupabase, siTailwindcss, siHtml5, siCss,
  siKotlin, siSwift, siR, siArduino, siRaspberrypi, siVercel, siGooglecloud, siPostman, siUnity, siBlender, siPlotly,
  siOllama, siAnthropic, siGooglegemini, siNextdotjs, siVite, siExpress, siFlutter, siDart, siPhp, siGithub, siGitlab,
  siNotion, siKaggle, siApachespark, siApachekafka, siApacheairflow, siMlflow, siWeightsandbiases, siPolars, siScipy,
  siSpacy, siGradio, siNeo4j, siElasticsearch, siGraphql, siBootstrap, siSass, siMarkdown, siLatex, siOverleaf,
  siAndroid, siAndroidstudio, siCloudflare, siNetlify, siDigitalocean, siNginx, siGnubash, siJenkins, siGithubactions,
  siTerraform, siAnsible, siSelenium, siPytest, siJest, siSpringboot, siNvidia, siOnnx, siAnaconda, siPrisma, siQt,
  siDotnet, siRuby, siRubyonrails, siVuedotjs, siAngular, siSvelte, siAstro, siElectron, siExpo, siQdrant, siMilvus,
  siOpenaigym, siRay, siDask, siYolo, siRoboflow, siUltralytics, siMediapipe, siGoogleanalytics, siWordpress,
  siShopify, siStripe, siUnrealengine, siGodotengine, siMacos, siApple, siVim, siNeovim, siGooglesheets, siJira,
  siTrello, siDiscord, siSocketdotio, siThreedotjs, siWebgl, siOpengl, siVulkan, siCmake, siBun, siDeno, siPnpm,
  siNpm, siYarn, siWebpack, siBabel, siEslint, siPrettier, siStorybook, siCypress, siMocha,
  siFrappe, siGoogleappsscript, siCloudflareworkers,
];

/** Lower case, with spaces and punctuation gone, so "Scikit-learn", "scikit learn" and "sklearn" can meet. */
const norm = (name: string) => name.toLowerCase().replace(/[^a-z0-9+#]/g, '');

// Other names people use for the same thing.
const ALIASES: Record<string, string> = {
  java: 'openjdk', js: 'javascript', ts: 'typescript', node: 'nodedotjs', golang: 'go', sklearn: 'scikitlearn',
  colab: 'googlecolab', html: 'html5', css3: 'css', postgres: 'postgresql', huggingfacetransformers: 'huggingface',
  transformers: 'huggingface', bash: 'gnubash', shell: 'gnubash', gemini: 'googlegemini', gcp: 'googlecloud',
  vue: 'vuedotjs', next: 'nextdotjs', threejs: 'threedotjs', 'c#': 'dotnet', csharp: 'dotnet', rails: 'rubyonrails',
  wandb: 'weightsandbiases', spark: 'apachespark', pyspark: 'apachespark', kafka: 'apachekafka', airflow: 'apacheairflow',
  cuda: 'nvidia', k8s: 'kubernetes', mongo: 'mongodb', tailwind: 'tailwindcss', springboot: 'springboot', gym: 'openaigym',
  yolov8: 'yolo', godot: 'godotengine', gymnasium: 'openaigym', cloudflared1: 'cloudflare', d1: 'cloudflare',
  frappeframework: 'frappe', appsscript: 'googleappsscript', unreal: 'unrealengine', claude: 'anthropic', tf: 'tensorflow', torch: 'pytorch',
};

const byName = new Map<string, SimpleIcon>();
for (const icon of LOGOS) {
  byName.set(icon.slug, icon);
  byName.set(norm(icon.title), icon);
}

// Ideas with no logo, and brands Simple Icons doesn't carry, get a line icon in their group's colour.
const database = '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>';
const cloud = '<path d="M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.1 9.1 4.5 4.5 0 0 0 7 18z"/>';
const chart = '<path d="M4 4v16h16"/><path d="M7 15l4-5 3 3 5-7"/>';
const brain = '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V6a2 2 0 0 0-3-2zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>';
const sparkle = '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>';
const braces = '<path d="M8 4C6 4 5 5 5 7v2c0 1.5-1 3-2 3 1 0 2 1.5 2 3v2c0 2 1 3 3 3M16 4c2 0 3 1 3 3v2c0 1.5 1 3 2 3-1 0-2 1.5-2 3v2c0 2-1 3-3 3"/>';
const grid = '<rect x="4" y="4" width="16" height="16"/><path d="M4 10h16M4 16h16M10 4v16"/>';
const LINES: Record<string, string> = {
  sql: database, chromadb: database, pinecone: database, vectordatabases: database, databases: database,
  aws: cloud, amazonwebservices: cloud, azure: cloud, cloudcomputing: cloud,
  matplotlib: chart, seaborn: chart, tableau: chart, powerbi: chart, statistics: chart, datavisualization: chart, dataanalysis: chart,
  excel: grid, microsoftexcel: grid, spreadsheets: grid,
  computervision: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  nlp: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  rag: '<path d="M14 3H6v18h6"/><path d="M14 3l4 4v5"/><circle cx="16.5" cy="16.5" r="3"/><path d="M19 19l2.5 2.5"/>',
  llms: sparkle, llm: sparkle, genai: sparkle, generativeai: sparkle, promptengineering: sparkle, openai: sparkle, chatgpt: sparkle, agents: sparkle, aiagents: sparkle,
  reinforcementlearning: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
  asr: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>',
  speechrecognition: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>',
  restapis: braces, restapi: braces, apis: braces, api: braces, json: braces,
  machinelearning: brain, deeplearning: brain, neuralnetworks: brain, ai: brain, artificialintelligence: brain,
  matlab: chart, xgboost: brain, lightgbm: brain,
};
// Anything else: a plain block.
const BLOCK = '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>';

/** Brand colours that would vanish on the dark slots (black, navy) are shown light instead. */
function onDark(hex: string): string {
  const n = parseInt(hex, 16);
  const lum = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  return lum < 0.28 ? '#e9ecf5' : `#${hex}`;
}

export interface SkillIcon {
  /** SVG markup for a 0 0 24 24 viewBox. */
  svg: string;
  color: string;
  /** Logos are filled shapes; line icons are strokes. */
  filled: boolean;
  /** Whether a real logo was found. */
  logo: boolean;
}

export function skillIcon(name: string, groupColor: string): SkillIcon {
  const key = norm(name);
  const icon = byName.get(key) ?? byName.get(ALIASES[key] ?? '');
  if (icon) return { svg: `<path d="${icon.path}"/>`, color: onDark(icon.hex), filled: true, logo: true };
  return { svg: LINES[key] ?? BLOCK, color: groupColor, filled: false, logo: false };
}

/** Names with a logo, for suggestions while typing in the editor. */
export const KNOWN_SKILLS = LOGOS.map((icon) => icon.title).sort((a, b) => a.localeCompare(b));
