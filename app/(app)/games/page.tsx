'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Brain, CheckCircle2, XCircle, RotateCcw, Trophy, Timer, Zap, Volume2, VolumeX } from 'lucide-react'

type Difficulty = 'easy' | 'medium' | 'hard'

type Question = {
  question: string
  options: string[]
  answer: number
  category: string
  difficulty: Difficulty
}

const QUESTIONS: Question[] = [
  { question: 'What does HTML stand for?', options: ['Hyper Text Markup Language', 'High Text Machine Language', 'Hyperlinks and Text Markup Language', 'Home Tool Markup Language'], answer: 0, category: 'Tech', difficulty: 'easy' },
  { question: 'What does CPU stand for?', options: ['Central Process Unit', 'Central Processing Unit', 'Computer Personal Unit', 'Central Program Unit'], answer: 1, category: 'Tech', difficulty: 'easy' },
  { question: 'What does CSS stand for?', options: ['Cascading Style Sheets', 'Computer Style Sheets', 'Creative Style System', 'Colorful Style Sheets'], answer: 0, category: 'Tech', difficulty: 'easy' },
  { question: 'What programming language is known for data science?', options: ['C++', 'Python', 'Ruby', 'PHP'], answer: 1, category: 'Tech', difficulty: 'medium' },
  { question: 'Which company developed the React library?', options: ['Google', 'Facebook', 'Microsoft', 'Amazon'], answer: 1, category: 'Tech', difficulty: 'medium' },
  { question: 'What does SQL stand for?', options: ['Structured Query Language', 'Simple Query Language', 'Standard Query Language', 'Sequential Query Language'], answer: 0, category: 'Tech', difficulty: 'easy' },
  { question: 'Which protocol is used for secure web browsing?', options: ['HTTP', 'FTP', 'HTTPS', 'SMTP'], answer: 2, category: 'Tech', difficulty: 'medium' },
  { question: 'What is the time complexity of binary search?', options: ['O(n)', 'O(log n)', 'O(n^2)', 'O(1)'], answer: 1, category: 'Tech', difficulty: 'hard' },
  { question: 'What is the largest planet in our solar system?', options: ['Saturn', 'Neptune', 'Jupiter', 'Mars'], answer: 2, category: 'Science', difficulty: 'easy' },
  { question: 'What is the chemical symbol for gold?', options: ['Au', 'Ag', 'Gd', 'Go'], answer: 0, category: 'Science', difficulty: 'easy' },
  { question: 'Which planet is known as the Red Planet?', options: ['Venus', 'Mars', 'Jupiter', 'Saturn'], answer: 1, category: 'Science', difficulty: 'easy' },
  { question: 'What is the powerhouse of the cell?', options: ['Nucleus', 'Ribosome', 'Mitochondria', 'Golgi'], answer: 2, category: 'Science', difficulty: 'medium' },
  { question: 'Who is the first person to walk on the moon?', options: ['Buzz Aldrin', 'Neil Armstrong', 'Yuri Gagarin', 'Michael Collins'], answer: 1, category: 'History', difficulty: 'easy' },
  { question: 'What year did the Philippines gain independence?', options: ['1946', '1945', '1898', '1935'], answer: 0, category: 'History', difficulty: 'medium' },
  { question: 'Who wrote the novel "Noli Me Tangere"?', options: ['Jose Rizal', 'Andres Bonifacio', 'Emilio Aguinaldo', 'Apolinario Mabini'], answer: 0, category: 'History', difficulty: 'easy' },
  { question: 'What is the capital of the Philippines?', options: ['Cebu', 'Davao', 'Manila', 'Baguio'], answer: 2, category: 'Geography', difficulty: 'easy' },
  { question: 'What is the largest ocean on Earth?', options: ['Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean', 'Pacific Ocean'], answer: 3, category: 'Geography', difficulty: 'easy' },
  { question: 'What is the capital of Japan?', options: ['Osaka', 'Tokyo', 'Kyoto', 'Nagoya'], answer: 1, category: 'Geography', difficulty: 'easy' },
]

const CATEGORIES = ['All', 'Tech', 'Science', 'History', 'Geography']
const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard']

const shuffle = <T,>(arr: T[]): T[] => [...arr].sort(() => Math.random() - 0.5)

const playSound = (type: 'correct' | 'wrong' | 'complete' | 'tick') => {
  if (typeof window === 'undefined') return
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)

    if (type === 'correct') {
      osc.frequency.setValueAtTime(523.25, ctx.currentTime)
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1)
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.2)
      gain.gain.setValueAtTime(0.15, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4)
      osc.start(ctx.currentTime)
      osc.stop(ctx.currentTime + 0.4)
    } else if (type === 'wrong') {
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(220, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.3)
      gain.gain.setValueAtTime(0.15, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3)
      osc.start(ctx.currentTime)
      osc.stop(ctx.currentTime + 0.3)
    } else if (type === 'complete') {
      osc.frequency.setValueAtTime(523.25, ctx.currentTime)
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.15)
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.3)
      osc.frequency.setValueAtTime(1046.5, ctx.currentTime + 0.45)
      gain.gain.setValueAtTime(0.15, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8)
      osc.start(ctx.currentTime)
      osc.stop(ctx.currentTime + 0.8)
    } else if (type === 'tick') {
      osc.frequency.setValueAtTime(880, ctx.currentTime)
      gain.gain.setValueAtTime(0.08, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1)
      osc.start(ctx.currentTime)
      osc.stop(ctx.currentTime + 0.1)
    }
  } catch (e) {
    console.error('Audio error:', e)
  }
}

export default function QuizGamePage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('easy')
  const [questions, setQuestions] = useState<Question[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [bestStreak, setBestStreak] = useState(0)
  const [showResult, setShowResult] = useState(false)
  const [finished, setFinished] = useState(false)
  const [started, setStarted] = useState(false)
  const [timeLeft, setTimeLeft] = useState(15)
  const [highScore, setHighScore] = useState(0)
  const [soundOn, setSoundOn] = useState(true)
  const tickPlayed = useRef(false)

  useEffect(() => {
    const saved = localStorage.getItem('quiz_high_score')
    if (saved) setHighScore(parseInt(saved))
  }, [])

  useEffect(() => {
    if (!started || finished) return
    if (timeLeft <= 0) {
      handleAnswer(-1)
      return
    }
    if (timeLeft <= 5 && !tickPlayed.current) {
      if (soundOn) playSound('tick')
      tickPlayed.current = true
    }
    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000)
    return () => clearTimeout(timer)
  }, [timeLeft, started, finished])

  const startQuiz = () => {
    let filtered = QUESTIONS
    if (selectedCategory !== 'All') filtered = filtered.filter((q) => q.category === selectedCategory)
    filtered = filtered.filter((q) => q.difficulty === selectedDifficulty)
    if (filtered.length === 0) filtered = QUESTIONS.filter((q) => q.category === selectedCategory || selectedCategory === 'All')
    const shuffledQuestions = shuffle(filtered).slice(0, 10)
    setQuestions(shuffledQuestions)
    setCurrentIndex(0)
    setSelectedAnswer(null)
    setScore(0)
    setStreak(0)
    setBestStreak(0)
    setShowResult(false)
    setFinished(false)
    setStarted(true)
    setTimeLeft(15)
    tickPlayed.current = false
  }

  const handleAnswer = useCallback(
    (index: number) => {
      if (selectedAnswer !== null) return
      const currentQuestion = questions[currentIndex]
      if (!currentQuestion) return

      setSelectedAnswer(index)
      const correct = index === currentQuestion.answer
      if (soundOn) playSound(correct ? 'correct' : 'wrong')

      if (correct) {
        const points = Math.max(5, timeLeft) + (streak >= 3 ? 5 : 0)
        setScore((s) => s + points)
        setStreak((st) => {
          const newStreak = st + 1
          setBestStreak((b) => Math.max(b, newStreak))
          return newStreak
        })
      } else {
        setStreak(0)
      }

      setShowResult(true)

      setTimeout(() => {
        if (currentIndex + 1 < questions.length) {
          setCurrentIndex((i) => i + 1)
          setSelectedAnswer(null)
          setShowResult(false)
          setTimeLeft(15)
          tickPlayed.current = false
        } else {
          setFinished(true)
          if (soundOn) playSound('complete')
          const finalScore = correct ? score + Math.max(5, timeLeft) + (streak >= 3 ? 5 : 0) : score
          if (finalScore > highScore) {
            setHighScore(finalScore)
            localStorage.setItem('quiz_high_score', finalScore.toString())
          }
        }
      }, 1600)
    },
    [selectedAnswer, questions, currentIndex, timeLeft, streak, score, highScore, soundOn]
  )

  const resetQuiz = () => {
    setStarted(false)
    setFinished(false)
  }

  if (!started) {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <Brain className="text-purple-400" size={32} />
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
              Quiz Game
            </h1>
            <p className="text-gray-500 text-sm">Choose category and difficulty to start</p>
          </div>
        </div>

        <div className="bg-[#1a1a25] border border-gray-800 rounded-3xl p-8 space-y-6">
          <div>
            <p className="text-sm text-gray-400 mb-3">Category</p>
            <div className="flex gap-2 flex-wrap">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                    selectedCategory === cat
                      ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
                      : 'bg-[#0f0f17] border border-gray-800 text-gray-400 hover:border-purple-500/40'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm text-gray-400 mb-3">Difficulty</p>
            <div className="flex gap-2 flex-wrap">
              {DIFFICULTIES.map((diff) => (
                <button
                  key={diff}
                  onClick={() => setSelectedDifficulty(diff)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium capitalize transition ${
                    selectedDifficulty === diff
                      ? diff === 'easy'
                        ? 'bg-green-500 text-white'
                        : diff === 'medium'
                        ? 'bg-yellow-500 text-black'
                        : 'bg-red-500 text-white'
                      : 'bg-[#0f0f17] border border-gray-800 text-gray-400 hover:border-gray-600'
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Trophy size={16} className="text-yellow-400" />
              High Score: <span className="text-yellow-400 font-semibold">{highScore}</span>
            </div>
            <button
              onClick={() => setSoundOn(!soundOn)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0f0f17] border border-gray-800 text-gray-400 hover:border-purple-500/40 text-sm transition"
            >
              {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
              {soundOn ? 'Sound ON' : 'Sound OFF'}
            </button>
          </div>

          <button
            onClick={startQuiz}
            className="w-full bg-gradient-to-r from-purple-500 to-pink-600 text-white py-3 rounded-xl font-semibold hover:opacity-90 transition"
          >
            Start Quiz
          </button>
        </div>
      </div>
    )
  }

  if (finished) {
    const percentage = questions.length > 0 ? Math.round((score / (questions.length * 15)) * 100) : 0
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-[#1a1a25] border border-gray-800 rounded-3xl p-8 text-center">
          <Trophy className="mx-auto text-yellow-400 mb-4" size={64} />
          <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent mb-2">
            Quiz Complete!
          </h1>
          <p className="text-gray-400 mb-6">Performance: {percentage}%</p>
          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="bg-[#0f0f17] border border-gray-800 rounded-xl p-4">
              <p className="text-xs text-gray-500">Score</p>
              <p className="text-2xl font-bold text-blue-400">{score}</p>
            </div>
            <div className="bg-[#0f0f17] border border-gray-800 rounded-xl p-4">
              <p className="text-xs text-gray-500">Best Streak</p>
              <p className="text-2xl font-bold text-orange-400">{bestStreak}</p>
            </div>
            <div className="bg-[#0f0f17] border border-gray-800 rounded-xl p-4">
              <p className="text-xs text-gray-500">High Score</p>
              <p className="text-2xl font-bold text-yellow-400">{highScore}</p>
            </div>
          </div>
          <button
            onClick={resetQuiz}
            className="bg-gradient-to-r from-purple-500 to-pink-600 px-8 py-3 rounded-xl text-white font-semibold hover:opacity-90 transition inline-flex items-center gap-2"
          >
            <RotateCcw size={20} /> Play Again
          </button>
        </div>
      </div>
    )
  }

  const currentQuestion = questions[currentIndex]
  if (!currentQuestion) return null

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6 gap-3">
        <div className="bg-[#1a1a25] border border-gray-800 rounded-xl px-4 py-2 flex items-center gap-2">
          <span className="text-xs text-gray-500">Q</span>
          <span className="text-sm font-bold text-white">{currentIndex + 1} / {questions.length}</span>
        </div>
        <div className={`px-4 py-2 rounded-xl flex items-center gap-2 font-semibold transition ${
          timeLeft <= 5 ? 'bg-red-500/20 text-red-400 border border-red-500/40' : 'bg-[#1a1a25] border border-gray-800 text-gray-300'
        }`}>
          <Timer size={16} /> {timeLeft}s
        </div>
        <div className="bg-[#1a1a25] border border-gray-800 rounded-xl px-4 py-2">
          <p className="text-xs text-gray-500">Score</p>
          <p className="text-lg font-bold text-blue-400">{score}</p>
        </div>
        <button
          onClick={() => setSoundOn(!soundOn)}
          className="p-2 rounded-xl bg-[#1a1a25] border border-gray-800 text-gray-400 hover:text-white transition"
        >
          {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
      </div>

      <div className="bg-[#1a1a25] border border-gray-800 rounded-3xl p-6 md:p-8">
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs font-semibold text-purple-400 bg-purple-500/10 border border-purple-500/20 px-3 py-1 rounded-full">
            {currentQuestion.category}
          </span>
          <div className="flex items-center gap-2 text-sm text-orange-400">
            <Zap size={14} /> Streak: {streak}
          </div>
        </div>

        <h2 className="text-xl md:text-2xl font-semibold text-white mb-6">
          {currentQuestion.question}
        </h2>

        <div className="space-y-3">
          {currentQuestion.options.map((option, index) => {
            const isSelected = selectedAnswer === index
            const isCorrect = index === currentQuestion.answer
            const showCorrect = showResult && isCorrect
            const showWrong = showResult && isSelected && !isCorrect

            return (
              <button
                key={index}
                onClick={() => handleAnswer(index)}
                disabled={selectedAnswer !== null}
                className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between ${
                  showCorrect
                    ? 'border-green-500 bg-green-500/10 text-green-300'
                    : showWrong
                    ? 'border-red-500 bg-red-500/10 text-red-300'
                    : 'border-gray-800 bg-[#0f0f17] text-gray-300 hover:border-purple-500/40 hover:bg-gray-800/30'
                }`}
              >
                <span className="font-medium">{option}</span>
                {showCorrect && <CheckCircle2 size={20} className="text-green-400" />}
                {showWrong && <XCircle size={20} className="text-red-400" />}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-4 h-2 bg-gray-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-300"
          style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
        />
      </div>
    </div>
  )
}
