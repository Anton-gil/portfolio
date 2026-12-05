// Everything on the site that isn't a project or a post. Edit this file to change it.
export const profile = {
  name: 'Anton Gilchrist',
  role: 'AI and data science engineer',
  // The hero line types these out one after another.
  roles: ['AI and data science engineer', 'Researcher', 'Builder', 'Hackathon regular'],
  // The LinkedIn headline, shown under the name on the LinkedIn post cards. Keep it the same as on LinkedIn.
  headline:
    'Aspiring Founder and Builder | Machine Learning, Automation & Applied AI | Growing through projects & experimentation | Loyola-ICAM College of Engineering & Technology.',
  location: 'Chennai, India',
  email: 'gilchristanton@gmail.com',
  links: {
    github: 'https://github.com/Anton-gil',
    linkedin: 'https://www.linkedin.com/in/anton-gilchrist',
    // Paste the full links here. A button only shows once its link is filled in.
    youtube: '',
    instagram: '',
  },
  // The public CV, with the phone number taken out. Replace the file in public/cv/ to update it.
  cv: '/cv/Anton_Gilchrist_CV.pdf',
  intro: 'I build AI that does the boring work, so nobody has to do it twice.',
  // In Anton's own voice, from his own answers. School, year and roles live in positions below, not here.
  about: [
    "I'm an aspiring founder and a professionally lazy engineer. If something takes ten seconds but I'll forget to do it, I'd rather spend an evening automating it. My LinkedIn connection requests send themselves, ten a day, because left to me they'd never happen. Most of what I build starts that way: find the easy way through a hard or boring problem, then make it run without me.",
    "On a team, I'm the one asking the awkward questions. What if someone uses it this way? What does this look like from the other side? In an argument I can usually hold three views at once: mine, yours, and what a stranger watching us would think. That's how I find the edge cases, and how I end up leading teams without the title. My output runs on mood. When I lock in, especially deep into a 36-hour hackathon, the room disappears.",
    "Long term, I want to build a deep tech company in a field where I'm hard to replace. I'm still finding that field. Meanwhile it's Minecraft, forever. My old PC couldn't run much else, so I spent hours researching and testing mods until it ran smoothly. Same instinct as everything else: when something doesn't work the way I need, I'd rather fix it properly than put up with it.",
    "If you're building something hard, or just want someone to ask the awkward questions early, I'd like to hear about it.",
  ],
  // The starting skills. Once skills are saved in the editor (/admin, Skills tab), the saved list is used instead.
  skills: [
    { group: 'Languages', color: '#ffc93c', items: ['Python', 'JavaScript', 'TypeScript', 'Java', 'C', 'C++', 'SQL'] },
    { group: 'ML and DL', color: '#ff6a3d', items: ['PyTorch', 'TensorFlow', 'Keras', 'Scikit-learn', 'OpenCV', 'LightGBM', 'Stable-Baselines3', 'Gymnasium'] },
    { group: 'AI', color: '#b98bff', items: ['Computer vision', 'NLP', 'RAG', 'LLMs', 'Reinforcement learning', 'ASR'] },
    { group: 'Data', color: '#3ff0c4', items: ['Pandas', 'NumPy', 'Matplotlib', 'Jupyter', 'PostgreSQL'] },
    { group: 'Web and cloud', color: '#6fd8ff', items: ['FastAPI', 'Flask', 'React', 'Vite', 'REST APIs', 'AWS', 'Cloudflare Workers', 'Cloudflare D1', 'GitHub Actions'] },
    { group: 'Enterprise', color: '#ff8fc8', items: ['Frappe Framework', 'Google Apps Script'] },
    { group: 'Tools', color: '#8fe36a', items: ['Git', 'VS Code', 'LangChain', 'ChromaDB', 'Figma', 'Colab'] },
  ],
  positions: [
    {
      kind: 'Work',
      title: 'Sales and marketing intern',
      org: 'Detlio',
      when: '2026, current',
      points: [
        'Pitching car garages across Chennai to partner with Detlio, a car wash and detailing booking platform.',
        'Building the supply side: finding garages, checking whether they are already listed, and signing them up.',
      ],
    },
    {
      kind: 'Work',
      title: 'Intern developer',
      org: 'Sedin Technologies',
      when: 'July 2026',
      points: [
        'Built an Employee Asset Management app on the Frappe Framework: asset lifecycle, service records, ownership tracking and damage reports.',
        "Added dashboard widgets, number cards, charts, workspace components and custom UI to Sedin's Asset Inspection product.",
        'Built custom HTML and CSS widgets and PDF export flows inside the Frappe stack.',
      ],
    },
    {
      kind: 'Work',
      title: 'AI intern',
      org: 'Apploom Technologies',
      when: '2026',
      points: [
        'Built end-to-end audio preprocessing pipelines for a Tamil speech recognition system behind a voice-based financial account tracker.',
        'Built an agentic AI chatbot for WhatsApp and Instagram that connects LLM workflows to backend services through FastAPI.',
        'Integrated machine learning into production application workflows as part of the engineering team.',
      ],
    },
    {
      kind: 'Education',
      title: 'B.Tech, Artificial Intelligence and Data Science',
      org: 'LICET, Chennai',
      when: '2024 to 2028',
      points: [
        'Loyola-ICAM College of Engineering and Technology. In third year as of 2026.',
        'Research project with the AI and DS department on reinforcement learning for Black Soldier Fly larva feed schedules.',
      ],
    },
    {
      kind: 'Leadership',
      title: 'Core team member',
      org: 'EnVision, LICET',
      when: '2026, current',
      points: [
        'Help run EnVision, which helps early-semester students form cross-domain teams and learn by building projects.',
        'Mentor teams on problem framing, project direction and execution.',
      ],
    },
    {
      kind: 'Leadership',
      title: 'Joint secretary',
      org: 'Rotaract Club of LICET',
      when: '2026 to 2027',
      points: ['Co-organise technical, social and student-development initiatives with people from across departments and colleges.'],
    },
    {
      kind: 'Leadership',
      title: 'Technical event host and organiser',
      org: 'LICET',
      when: '2026',
      points: [
        'Hosted an inter-college technical event: participant flow, coordination and fixing problems live.',
        "Built Riddler's Escape, the platform that ran the event's challenge, timing, scoring and anti-cheat.",
      ],
    },
    {
      kind: 'Leadership',
      title: 'Creative head',
      org: 'Department of AI and DS, LICET',
      when: '2024 to 2026',
      points: ['Led creative direction for department events and communication across two terms.'],
    },
    {
      kind: 'Leadership',
      title: 'Pro team member',
      org: 'Rotaract Club of LICET',
      when: '2025 to 2026',
      points: ['Supported execution, logistics and documentation for club initiatives and events.'],
    },
    {
      kind: 'Bootcamp',
      title: 'AI for Future Workforce Student Bootcamp',
      org: 'Intel, STPI Chennai',
      when: '2026',
      points: ['Selected for the bootcamp. Design thinking, product thinking and problem framing for AI products.'],
    },
    { kind: 'Course', title: 'Introduction to RAG', org: 'IBM SkillsBuild', when: '', points: [] },
    { kind: 'Course', title: 'Practical RAG', org: 'IBM SkillsBuild', when: '', points: [] },
    { kind: 'Course', title: 'Ethical Considerations in AI', org: 'IBM SkillsBuild', when: '', points: [] },
    { kind: 'Course', title: 'Foundations of French', org: 'SWAYAM, IIM Bangalore', when: '', points: [] },
    { kind: 'Course', title: 'Database Programming with SQL', org: 'Oracle', when: '', points: [] },
    { kind: 'Course', title: 'IoT and IoRT', org: 'Value added course', when: '', points: [] },
    { kind: 'Workshop', title: 'Web3 workshop', org: 'Department of AI and DS, LICET', when: '', points: [] },
  ],
  research: [
    {
      status: 'Presented',
      title: 'Medical disease detection improvement',
      venue: 'International Conference on Artificial Intelligence, Loyola College',
      when: '2025',
      points: [
        'Proposed and validated an improved AI pipeline for medical disease detection.',
        'Selected for presentation from a competitive pool. I did the research on my own, as a second-year undergraduate.',
      ],
    },
  ],
  // Most recent first, as far as the dates are known.
  hackathons: [
    {
      name: 'Amazon ML Challenge',
      detail: 'National ML challenge. Matched millions of noisy business records with LightGBM and fine-tuned cross-encoders',
      place: 'Amazon, 2026',
      badge: 'Score 0.97748',
    },
    {
      name: 'Multipli Hackathon',
      detail: "GraVITas'26. Red Queen, an attack-and-guard security advisor for DeFi contracts",
      place: 'VIT, 2026',
      badge: '',
    },
    {
      name: 'IETE LICET HackOn',
      detail: "Inception '26. An autonomous rover that decides on board whether a find is worth leaving its mission for",
      place: 'LICET, 2026',
      badge: 'Finalist',
    },
    {
      name: 'DataForge 2026',
      detail: 'Pathway track. An interactive lesson on sparse activations in a reimplemented BDH language model',
      place: 'IIT Kharagpur, online, 2026',
      badge: '',
    },
    {
      name: 'TN-IMPACT',
      detail: 'State-level FinTech and insurance hackathon. ClaimSense.ai, demoed live as a working MVP',
      place: 'KIT Coimbatore, 2026',
      badge: 'State level',
    },
    { name: 'Ctrl+Alt+Hack', detail: 'Hackathon. A medical insurance automation prototype', place: 'LICET CSE', badge: '' },
    {
      name: 'Neurathon',
      detail: '30-hour hackathon. ideanow, an AI tool that turns research into student project ideas',
      place: 'New Prince Shri Bhavani College of Engineering and Technology',
      badge: '',
    },
    { name: 'TryCode', detail: 'Coding competition', place: 'LICET', badge: '3rd place' },
    { name: 'Armageddon', detail: 'Game building competition, top 6', place: 'LICET FabLab', badge: 'Finalist' },
    { name: 'NextGen Buildathon', detail: 'Buildathon', place: 'SQ1', badge: '' },
    { name: 'TetherX', detail: 'Hackathon', place: 'VIT CodeChef', badge: '' },
  ],
};
