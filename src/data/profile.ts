export interface SocialLink {
  label: string
  url: string
}

export interface Profile {
  name: string
  role: string
  affiliation: string
  bio: string
  avatar?: string
  emails: string[]
  interests: string[]
  location: string
  links: SocialLink[]
}

export const profile: Profile = {
  name: 'Zhu Zimo',
  role: 'Undergraduate Student',
  affiliation: 'Shanghai Jiao Tong University | Software Engineering',
  bio: 'I am an undergraduate student in Software Engineering at Shanghai Jiao Tong University, with interests in Machine Learning, System, and Storage. My work spans machine learning, systems engineering, storage engines, and full-stack software development, with a focus on building reliable, high-performance systems.',
  emails: ['lansgossip@gmail.com', '3088421890@qq.com'],
  interests: ['Machine Learning', 'System', 'Storage'],
  location: 'Shanghai, China',
  links: [
    { label: 'GitHub', url: 'https://github.com/waterfall1889' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/zimo-zhu-9155a7371/' },
    // { label: 'Google Scholar', url: 'https://scholar.google.com' },
    // { label: 'CV', url: '/cv.pdf' },
  ],
}
