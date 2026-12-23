/**
 * The nine projects. Everything written here comes from the public repositories (README, source and
 * description on GitHub) or, for the three private ValQ products, from the one-line descriptions
 * Siddhik gave. Private repositories are never linked.
 */
export type Project = {
  id: string; set: 'ai' | 'valq'; title: string; kind: string; line: string; about: string[]; tags: string[];
  repo?: string; site?: { href: string; label: string }; art: string; alt: string;
  shot?: { src: string; w: number; h: number; caption: string }; live?: 'marks' | 'houses' | 'tables';
};
const gh = 'https://github.com/gadakarisiddhik/';
export const projects: Project[] = [
  { id: 'marks', set: 'ai', title: 'Student Marks Prediction', kind: 'ML, regression', line: 'Type in your study hours and it predicts your exam marks.',
    about: ['A linear regression model learns from ten rows of study hours and marks. It checks what you type, predicts a mark, tells you how that performance rates and plots your point on the line.'],
    tags: ['Python', 'scikit-learn', 'Pandas', 'Matplotlib'], repo: gh + 'Student-Marks-Prediction-Using-Python-AIML', art: 'marks', live: 'marks',
    alt: 'Ten gold pencils in a row, each one taller than the last, with a dark rod laid across the tips.',
    shot: { src: 'marks', w: 640, h: 480, caption: 'The program’s own plot, from the repository' } },
  { id: 'houses', set: 'ai', title: 'House Price Prediction', kind: 'ML, regression', line: 'Describe a house and get an estimated price in rupees.',
    about: ['A Streamlit app that takes area, location, bedrooms, bathrooms, age and floor. A pipeline fills missing values, encodes the location and feeds a linear regression.', 'The repository also explores the classic Boston housing data. You can try that relationship below.'],
    tags: ['Python', 'Streamlit', 'scikit-learn', 'Pandas'], repo: gh + 'House-Price-Prediction', art: 'houses', live: 'houses',
    alt: 'A small town of white houses with dark roofs on a gold ground. One house is pink.',
    shot: { src: 'houses', w: 1400, h: 760, caption: 'The Streamlit app, from the repository' } },
  { id: 'airguard', set: 'ai', title: 'AIRGUARD Air Quality Monitor', kind: 'IoT, real-time monitoring', line: 'A small device that watches the air and sounds a buzzer when it turns unsafe.',
    about: ['An ESP32 reads an MQ-2 gas sensor and a DHT22 for temperature and humidity. It shows the readings on a small OLED screen, sends them to Firebase and moves between safe, warning and danger.', 'It keeps monitoring when the Wi-Fi drops and reconnects by itself.'],
    tags: ['ESP32', 'Arduino C++', 'Firebase', 'MQ-2 and DHT22'], repo: gh + 'Air-Quality-Monitor-AIRGUARD-', art: 'airguard',
    alt: 'A green circuit board with a round gold gas sensor, a small screen and a buzzer. White and pink specks rise from the sensor.',
    shot: { src: 'airguard', w: 1400, h: 640, caption: 'The live dashboard, from the repository' } },
  { id: 'health', set: 'ai', title: 'AI Health Risk Assessment System', kind: 'AI, healthcare', line: 'Brings patient data, documents and images together to assess health risk.',
    about: ['A Flask web application that assesses health risks and predicts possible diseases from patient data, medical documents, PDFs and images.', 'A student project. It does not replace a doctor.'],
    tags: ['Python', 'Flask', 'Machine learning'], repo: gh + 'AI-Health-Risk-Assessment-System', art: 'health',
    alt: 'A tall stack of paper records with a pink heartbeat line lying across the top sheet.' },
  { id: 'jarvis', set: 'ai', title: 'MyJarvis AI', kind: 'AI assistant, automation', line: 'A voice assistant that answers with models running on your own computer.',
    about: ['Say “Jarvis” to wake it. A router reads each request and hands it to a general, coding or reasoning model through Ollama, and the reply is spoken back.', 'It remembers the conversation, looks things up on Wikipedia and opens websites. There is a chat page as well.'],
    tags: ['Python', 'Flask', 'Ollama', 'Speech recognition'], repo: gh + 'MyJarvis-AI', art: 'jarvis',
    alt: 'A dark polished sphere inside a ring of white and gold bars that rise and fall like a voice.' },
  { id: 'titanic', set: 'ai', title: 'Titanic Survival Prediction', kind: 'ML, classification', line: 'Which passenger details moved with survival?',
    about: ['A study of the Titanic passenger list. The code in the repository so far measures how strongly each detail, such as class, age and fare, moves with survival, and draws it as a heatmap.', 'Each block in the picture is one real pair from that table. Taller means a stronger link.'],
    tags: ['Python', 'Pandas', 'Seaborn', 'Matplotlib'], repo: gh + 'Titanic-Survival-Prediction-in-Python---Machine-Learning-Project', art: 'titanic',
    alt: 'A seven by seven field of blocks at different heights, with a gold diagonal running through it.',
    shot: { src: 'titanic', w: 640, h: 480, caption: 'The heatmap, from the repository' } },
  { id: 'mr360', set: 'valq', title: 'MR-360', kind: 'ValQ Studio product', line: 'A medical representative reporting and management system.',
    about: ['One of three products from ValQ Studio, my own company. The code is private.'],
    tags: ['Reporting', 'Management system'], art: 'mr360', alt: 'A clipboard with a ticked checklist, surrounded by pink, white and green medicine capsules.' },
  { id: 'gym', set: 'valq', title: 'Oproid Gym SaaS', kind: 'ValQ Studio product', line: 'A gym management SaaS product.',
    about: ['One of three products from ValQ Studio, my own company. The code is private.'],
    tags: ['SaaS', 'Gym management'], art: 'gym', alt: 'A large gold dumbbell on green, with a smaller pink one and a stack of weight plates behind it.' },
  { id: 'spicy', set: 'valq', title: 'Spicy POS SaaS', kind: 'ValQ Studio product', line: 'A restaurant QR-based ordering system.',
    about: ['One of three products from ValQ Studio, my own company. The code is private.', 'The drawing below shows the idea. Move across the tables.'],
    tags: ['SaaS', 'QR ordering', 'Restaurants'], art: 'pos', live: 'tables', alt: 'A gold table sign with a square code on a white plate, next to red and green chillies.' },
];
