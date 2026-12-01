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
    "I'm a third-year B.Tech student in AI and data science at LICET, Chennai. In my AI internship I worked on a production speech recognition pipeline and shipped an agentic chatbot. I've also trained reinforcement learning agents and built medical imaging models on real clinical data.",
    "I presented research at an international conference on AI, built deep learning tools with Agarwal's Eye Hospitals, and I keep turning up at state and national hackathons. I'm comfortable across the ML stack, from data engineering to deployment. Right now I'm also learning the business side as a sales and marketing intern at Detlio.",
  ],
  facts: ['B.Tech AI and DS, 3rd year', 'LICET, Chennai, 2024 to 2028', 'Intern at Detlio', 'Former AI intern at Apploom'],
  // The starting skills. Once skills are saved in the editor (/admin, Skills tab), the saved list is used instead.
  skills: [
    { group: 'Languages', color: '#ffc93c', items: ['Python', 'JavaScript', 'TypeScript', 'Java', 'C', 'C++', 'SQL'] },
    { group: 'ML and DL', color: '#ff6a3d', items: ['PyTorch', 'TensorFlow', 'Keras', 'Scikit-learn', 'OpenCV'] },
    { group: 'AI', color: '#b98bff', items: ['Computer vision', 'NLP', 'RAG', 'LLMs', 'Reinforcement learning', 'ASR'] },
    { group: 'Data', color: '#3ff0c4', items: ['Pandas', 'NumPy', 'Matplotlib', 'Jupyter', 'PostgreSQL'] },
    { group: 'Web and cloud', color: '#6fd8ff', items: ['FastAPI', 'Flask', 'React', 'REST APIs', 'AWS'] },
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
        'Loyola-ICAM College of Engineering and Technology. In third year as of 2026.',
        'Research project with the AI and DS department on reinforcement learning for Black Soldier Fly larva feed schedules.',
      ],
    },
    { kind: 'Course', title: 'Introduction to RAG', org: 'IBM SkillsBuild', when: '', points: [] },
    { kind: 'Course', title: 'Practical RAG', org: 'IBM SkillsBuild', when: '', points: [] },
    { kind: 'Course', title: 'Ethical Considerations in AI', org: 'IBM SkillsBuild', when: '', points: [] },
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
        "The idea grew out of the MGD Identifier work with Agarwal's Eye Hospitals.",
        'Selected for presentation from a competitive pool, as a second-year undergraduate.',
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
      name: "IETE Inception '26",
      detail: 'An autonomous rover that decides on board whether a find is worth leaving its mission for',
      place: 'IETE, 2026',
      badge: 'Finalist',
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
