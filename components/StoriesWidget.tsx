'use client'

import { useState } from 'react'
import { BookOpen, Clock, Search, Sparkles, X } from 'lucide-react'

type Story = {
  id: number
  title: string
  category: string
  readTime: string
  content: string
  emoji: string
  image: string
}

const STORIES: Story[] = [
  // HISTORY (5)
  { id: 1, title: 'The History of the Philippines', category: 'History', readTime: '3 min', emoji: '🇵🇭', image: 'https://images.unsplash.com/photo-1518509562904-e7ef99cdcc86?w=800&q=80', content: 'The Philippines has a rich history that began with indigenous communities long before the Spanish arrived in 1521. Lapu-Lapu was the first hero to resist colonization at Mactan. In 1896, the Philippine Revolution erupted under Andres Bonifacio, and in 1898 Emilio Aguinaldo declared independence. True independence was finally granted on July 4, 1946, after World War II.' },
  { id: 2, title: 'The First Computer Programmer', category: 'History', readTime: '3 min', emoji: '👩‍💻', image: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&q=80', content: 'Ada Lovelace is considered the first computer programmer in history. In 1843, she wrote an algorithm for Charles Babbage\'s Analytical Engine, a mechanical computer that was never built in her lifetime. Her ideas about programming and computation were ahead of her time by over a century. The Ada programming language is named in her honor.' },
  { id: 3, title: 'The Great Wall of China', category: 'History', readTime: '2 min', emoji: '🏯', image: 'https://images.unsplash.com/photo-1508804185872-d7badad00f7d?w=800&q=80', content: 'The Great Wall of China stretches over 21,000 kilometers across northern China. It was built over many centuries, beginning in the 7th century BC, to protect Chinese states from invasions. The wall is not a single continuous structure but a series of walls, watchtowers, and fortresses. It is one of the most impressive architectural feats in human history.' },
  { id: 4, title: 'The Fall of the Roman Empire', category: 'History', readTime: '3 min', emoji: '🏛️', image: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=800&q=80', content: 'The Roman Empire, once the most powerful civilization in the Western world, fell in 476 AD when the last emperor was deposed. Historians cite multiple causes: economic troubles, military overspending, political instability, and invasions by Germanic tribes. The fall marked the beginning of the Middle Ages in Europe and reshaped the course of Western history.' },
  { id: 5, title: 'The Invention of the Printing Press', category: 'History', readTime: '2 min', emoji: '📜', image: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=800&q=80', content: 'Johannes Gutenberg invented the movable-type printing press around 1440 in Germany. This invention revolutionized the spread of knowledge by making books affordable and accessible. It played a crucial role in the Renaissance, the Reformation, and the Scientific Revolution, and is considered one of the most important inventions in human history.' },
  // TECH (5)
  { id: 6, title: 'How Does the Internet Work?', category: 'Tech', readTime: '3 min', emoji: '🌐', image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800&q=80', content: 'The internet is a vast network of interconnected computers. It uses a protocol called TCP/IP to send data between devices. When you open a website, your browser sends a request to a server, which returns HTML, CSS, and JavaScript files. Data travels through routers, switches, and fiber optic cables around the world at the speed of light.' },
  { id: 7, title: 'How Does AI Work?', category: 'Tech', readTime: '3 min', emoji: '🤖', image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&q=80', content: 'Artificial Intelligence uses mathematical models called neural networks to learn from data. Through a process called "training," AI recognizes patterns and makes predictions. Modern AI like ChatGPT uses a "transformer" architecture with billions of parameters, allowing it to understand and generate human language.' },
  { id: 8, title: 'What is Cloud Computing?', category: 'Tech', readTime: '2 min', emoji: '☁️', image: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=800&q=80', content: 'Cloud computing is the delivery of computing services over the internet. Instead of storing data and running applications on local computers, businesses and individuals rent resources from cloud providers like AWS, Google Cloud, and Azure. This allows for scalability, cost-efficiency, and access from anywhere in the world.' },
  { id: 9, title: 'The Rise of Smartphones', category: 'Tech', readTime: '2 min', emoji: '📱', image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&q=80', content: 'The first smartphone, the IBM Simon, was released in 1994. However, it was Apple\'s iPhone (2007) that truly revolutionized the industry. Smartphones combine a phone, camera, computer, and internet into one device. Today, over 6 billion people use smartphones worldwide, making them the most widely used technology in history.' },
  { id: 10, title: 'What is Blockchain?', category: 'Tech', readTime: '3 min', emoji: '⛓️', image: 'https://images.unsplash.com/photo-1639762681485-074b7f938ba0?w=800&q=80', content: 'Blockchain is a decentralized digital ledger that records transactions across many computers. Each block contains a cryptographic hash of the previous block, making it tamper-proof. It is the technology behind cryptocurrencies like Bitcoin, but it can also be used for supply chain tracking, digital identity, and smart contracts.' },
  // SCIENCE (5)
  { id: 11, title: 'The Mystery of Black Holes', category: 'Science', readTime: '4 min', emoji: '🕳️', image: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=800&q=80', content: 'A black hole is a region in space where gravity is so strong that nothing, not even light, can escape. They form when massive stars collapse under their own gravity. The closest black hole to Earth is Sagittarius A* at the center of the Milky Way, about 26,000 light-years away. Scientists still do not fully understand what happens inside a black hole.' },
  { id: 12, title: 'The Importance of Sleep', category: 'Science', readTime: '2 min', emoji: '😴', image: 'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?w=800&q=80', content: 'Sleep is not a luxury — it is a necessity. During sleep, the brain organizes memories and cleans out toxins. Sleep deprivation is linked to poor memory, mood swings, and higher disease risk. Experts recommend 7-9 hours of sleep per night for adults to function optimally.' },
  { id: 13, title: 'The Ocean\'s Secrets', category: 'Science', readTime: '2 min', emoji: '🌊', image: 'https://images.unsplash.com/photo-1439405326854-014607f694d7?w=800&q=80', content: 'The Pacific Ocean is the largest and deepest ocean on Earth, covering about 165 million square kilometers — larger than all land combined. Its deepest point, the Mariana Trench, reaches 11,034 meters. Thousands of islands and marine species remain undiscovered in its depths.' },
  { id: 14, title: 'What is DNA?', category: 'Science', readTime: '3 min', emoji: '🧬', image: 'https://images.unsplash.com/photo-1628595351029-c2bf17511435?w=800&q=80', content: 'DNA (deoxyribonucleic acid) is the molecule that carries genetic instructions for life. It has a double helix structure and is made of four chemical bases: adenine, thymine, cytosine, and guanine. DNA contains the blueprint for building and maintaining every living organism.' },
  { id: 15, title: 'The Sun\'s Energy', category: 'Science', readTime: '2 min', emoji: '☀️', image: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?w=800&q=80', content: 'The Sun produces energy through nuclear fusion in its core, converting hydrogen into helium. It generates about 3.8 x 10^26 watts of energy per second. This energy powers all life on Earth, drives weather patterns, and is the source of solar energy that humans can harvest with panels.' },
  // LIFE (5)
  { id: 16, title: 'Tips for a Productive Day', category: 'Life', readTime: '2 min', emoji: '⚡', image: 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=800&q=80', content: 'Productivity is not just about doing many things, but about doing the right things. Start your day by setting 3 priorities. Use the Pomodoro Technique: 25 minutes of focus, 5 minutes of rest. Avoid multitasking as it lowers efficiency. And never forget to rest — the brain needs sleep and breaks to recharge.' },
  { id: 17, title: 'The Power of Habit', category: 'Life', readTime: '2 min', emoji: '🔄', image: 'https://images.unsplash.com/photo-1483058712412-4245e9b90334?w=800&q=80', content: 'Habits are formed through a loop: cue, routine, reward. By understanding this loop, you can build good habits and break bad ones. Small changes compound over time — improving just 1% each day makes you 37 times better in a year. Consistency beats intensity.' },
  { id: 18, title: 'How to Build Confidence', category: 'Life', readTime: '2 min', emoji: '💪', image: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&q=80', content: 'Confidence is not something you are born with — it is built through action. Start with small wins, practice self-compassion, and step outside your comfort zone. Confidence grows when you take action despite fear. Remember: the goal is progress, not perfection.' },
  { id: 19, title: 'The Art of Learning', category: 'Life', readTime: '3 min', emoji: '📚', image: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800&q=80', content: 'Learning is a lifelong process. The best learners use spaced repetition, active recall, and teach others what they learn. Learning is most effective when it is active and when you connect new knowledge to what you already know. Never stop learning — it is the key to growth.' },
  { id: 20, title: 'Finding Your Purpose', category: 'Life', readTime: '2 min', emoji: '🎯', image: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=800&q=80', content: 'Purpose is not something you find once — it evolves over time. Reflect on what you enjoy, what you are good at, and what the world needs. Purpose is found at the intersection of passion, skill, and impact. Start small, experiment, and let your purpose reveal itself through action.' },
  // BUSINESS (5)
  { id: 21, title: 'Starting a Small Business', category: 'Business', readTime: '3 min', emoji: '💼', image: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=800&q=80', content: 'Starting a small business requires a clear plan, a target market, and a solid budget. Begin with market research, create a business plan, register your business, and build a digital presence. Most successful businesses start small and grow through customer feedback and iteration.' },
  { id: 22, title: 'The Power of Investing Early', category: 'Business', readTime: '2 min', emoji: '📈', image: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&q=80', content: 'Investing early gives you the power of compound interest. Even small amounts invested consistently over time can grow significantly. Diversify your investments across stocks, bonds, and real estate. The best time to start investing is now — time is your greatest asset.' },
  { id: 23, title: 'Effective Marketing Strategies', category: 'Business', readTime: '3 min', emoji: '📣', image: 'https://images.unsplash.com/photo-1557838923-2985c318be48?w=800&q=80', content: 'Effective marketing starts with knowing your audience. Use content marketing, social media, and email campaigns to reach customers. Test and measure everything — what works for one business may not work for another. Consistency and authenticity build brand trust.' },
  { id: 24, title: 'The Importance of Customer Service', category: 'Business', readTime: '2 min', emoji: '🤝', image: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=800&q=80', content: 'Great customer service turns customers into loyal fans. Respond quickly, listen actively, and solve problems with empathy. A good experience leads to positive word-of-mouth, which is the most powerful marketing tool. Invest in customer service — it pays off in customer retention.' },
  { id: 25, title: 'Building a Personal Brand', category: 'Business', readTime: '2 min', emoji: '🌟', image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&q=80', content: 'A personal brand is what people think of you when you are not in the room. Share your knowledge, be consistent, and help others. Building a personal brand takes time but opens many opportunities — jobs, collaborations, and business partnerships.' },
]

const CATEGORIES = ['All', 'History', 'Tech', 'Science', 'Life', 'Business']

export default function StoriesWidget() {
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [activeStory, setActiveStory] = useState<Story | null>(null)

  const filteredStories = STORIES
    .filter((s) => selectedCategory === 'All' || s.category === selectedCategory)
    .filter((s) => s.title.toLowerCase().includes(search.toLowerCase()) || s.content.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="mt-10">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <BookOpen className="text-blue-400" size={22} />
          <h2 className="text-xl font-semibold">Daily Reads</h2>
        </div>
        <Sparkles className="text-purple-400" size={18} />
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
          <input
            type="text"
            placeholder="Search stories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#1a1a25] border border-gray-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500/40"
          />
        </div>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
              selectedCategory === cat
                ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                : 'bg-[#1a1a25] border border-gray-800 text-gray-400 hover:border-blue-500/40'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filteredStories.length === 0 && (
          <p className="text-gray-500 text-center py-8 col-span-2">No stories found.</p>
        )}
        {filteredStories.map((story) => (
          <button
            key={story.id}
            onClick={() => setActiveStory(story)}
            className="text-left bg-[#1a1a25] border border-gray-800 rounded-2xl overflow-hidden hover:border-blue-500/40 hover:-translate-y-0.5 transition group"
          >
            <div className="relative h-32 overflow-hidden">
              <img
                src={story.image}
                alt={story.title}
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1a1a25] to-transparent" />
            </div>
            <div className="p-5">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20">
                  {story.category}
                </span>
                <span className="text-xs text-gray-500 flex items-center gap-1">
                  <Clock size={12} /> {story.readTime}
                </span>
              </div>
              <h3 className="font-semibold text-white text-lg">{story.title}</h3>
              <p className="text-sm text-gray-400 mt-1 line-clamp-2">{story.content}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Full View Modal */}
      {activeStory && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setActiveStory(null)}
        >
          <div
            className="bg-[#14141f] border border-gray-800 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-56 overflow-hidden rounded-t-3xl">
              <img
                src={activeStory.image}
                alt={activeStory.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#14141f] via-transparent to-transparent" />
              <button
                onClick={() => setActiveStory(null)}
                className="absolute top-4 right-4 p-2 rounded-xl bg-black/50 backdrop-blur text-gray-200 hover:text-white transition"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-8 -mt-8 relative">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs text-blue-400 bg-blue-500/10 px-3 py-1 rounded-full border border-blue-500/20">
                  {activeStory.category}
                </span>
                <span className="text-xs text-gray-500 flex items-center gap-1">
                  <Clock size={12} /> {activeStory.readTime}
                </span>
              </div>
              <h1 className="text-3xl font-bold text-white mb-4">
                {activeStory.title}
              </h1>
              <p className="text-gray-300 leading-relaxed whitespace-pre-wrap">
                {activeStory.content}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
