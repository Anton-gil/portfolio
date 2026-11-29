// Everything on the site that isn't a project or a post. Edit this file to change it.
export const profile = {
  name: 'Anton Gilchrist',
  role: 'AI and data science engineer',
  // The hero line types these out one after another.
  roles: ['AI and data science engineer', 'Researcher', 'Builder', 'Hackathon regular'],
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
  intro: 'I build machine learning systems that leave the notebook: speech pipelines, agentic chatbots, RL agents and medical imaging models.',
  about: [
    "I'm a second-year B.Tech student in AI and data science at LICET, Chennai. I've shipped speech recognition pipelines and agentic chatbots in production, trained reinforcement learning agents, and built medical imaging models on real clinical data.",
    "I presented research at an international conference on AI, built deep learning tools with Agarwal's Eye Hospitals, and I keep turning up at state and national hackathons. I'm comfortable across the ML stack, from data engineering to deployment.",
  ],
  facts: ['B.Tech AI and DS, 2024 to 2028', 'LICET, Chennai', 'AI intern at Apploom'],
  // The starting skills. Once skills are saved in the editor (/admin, Skills tab), the saved list is used instead.
  skills: [
    { group: 'Languages', color: '#ffc93c', items: ['Python', 'JavaScript', 'Java', 'C', 'C++', 'SQL'] },
    { group: 'ML and DL', color: '#ff6a3d', items: ['PyTorch', 'TensorFlow', 'Keras', 'Scikit-learn', 'OpenCV'] },
    { group: 'AI', color: '#b98bff', items: ['Computer vision', 'NLP', 'RAG', 'LLMs', 'Reinforcement learning', 'ASR'] },
    { group: 'Data', color: '#3ff0c4', items: ['Pandas', 'NumPy', 'Matplotlib', 'Jupyter'] },
    { group: 'Web and cloud', color: '#6fd8ff', items: ['FastAPI', 'Flask', 'REST APIs', 'AWS'] },
    { group: 'Tools', color: '#8fe36a', items: ['Git', 'LangChain', 'ChromaDB', 'Figma', 'Colab'] },
  ],
  positions: [
    {
      kind: 'Work',
      title: 'AI intern',
      org: 'Apploom Technologies',
      when: '2026',
      points: [
        'Worked on audio preprocessing pipelines for a Tamil speech recognition system behind a voice-based financial account tracker.',
        'Built an AI chatbot for WhatsApp and Instagram that automates tasks through FastAPI backend workflows.',
        'Integrated ML models into live production infrastructure as part of the core engineering team.',
      ],
    },
    {
      kind: 'Education',
      title: 'B.Tech, Artificial Intelligence and Data Science',
      org: 'LICET, Chennai',
      when: '2024 to 2028',
      points: [
        'Loyola-ICAM College of Engineering and Technology.',
        'Running an active research project with the AI and DS department on reinforcement learning for larvae feed schedules.',
      ],
    },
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
        'Selected for presentation from a competitive pool, as a second-year undergraduate.',
      ],
    },
  ],
  hackathons: [
    { name: 'TN-IMPACT', detail: 'State-level hackathon, FinTech and insurance track', place: 'KIT, 2026', badge: 'State level' },
    { name: 'TryCode', detail: 'Coding competition', place: 'LICET', badge: '3rd place' },
    { name: 'Armageddon', detail: 'Game building competition', place: 'LICET FabLab', badge: 'Finalist' },
    { name: 'Neurathon', detail: 'Hackathon', place: 'New Prince College', badge: '' },
    { name: 'Ctrl+Alt+Hack', detail: 'Hackathon', place: 'LICET', badge: '' },
    { name: 'NextGen Buildathon', detail: 'Buildathon', place: 'SQ1', badge: '' },
    { name: 'TetherX', detail: 'Hackathon', place: 'VIT CodeChef', badge: '' },
  ],
};
