require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const { connectDB } = require('../config/db');
const { RecoveryProgram } = require('../models/RecoveryProgram');

const PROGRAMS = [
  {
    title: 'Exam Stress Reset',
    category: 'exam_stress',
    description: 'A 7-day program to manage exam pressure, build focus, and reduce anxiety before exams.',
    emoji: '📚',
    durationDays: 7,
    targetSeverity: ['mild', 'moderate'],
    days: [
      { dayNumber: 1, title: 'Acknowledge the pressure', tasks: ['Write down 3 things stressing you about exams', 'Take 5 deep breaths before studying', 'Set a realistic study goal for today'], affirmation: 'I am capable of handling this one step at a time.', exercise: 'Box breathing: 4s in, 4s hold, 4s out, 4s hold. Repeat 5 times.' },
      { dayNumber: 2, title: 'Build your study rhythm', tasks: ['Try one 25-min Pomodoro session', 'Take a 10-min walk after studying', 'Avoid phone for 1 hour before sleep'], affirmation: 'Progress, not perfection.', exercise: '5-minute body scan meditation before bed.' },
      { dayNumber: 3, title: 'Manage the inner critic', tasks: ['Notice one negative thought and reframe it', 'Talk to a friend or family member for 10 minutes', 'Write one thing you did well today'], affirmation: 'My worth is not defined by my marks.', exercise: 'Journaling: What am I afraid of? What is the realistic outcome?' },
      { dayNumber: 4, title: 'Rest is productive', tasks: ['Take a proper lunch break away from books', 'Sleep 7-8 hours tonight', 'Do something enjoyable for 30 minutes'], affirmation: 'Rest makes me sharper and stronger.', exercise: 'Progressive muscle relaxation before sleep.' },
      { dayNumber: 5, title: 'Focus on what you can control', tasks: ['List 3 topics you feel confident about', 'Review notes using active recall', 'Avoid comparing yourself to others today'], affirmation: 'I focus on my own journey.', exercise: 'Anulom Vilom breathing for 5 minutes.' },
      { dayNumber: 6, title: 'Prepare your mind', tasks: ['Organize your study space', 'Eat a nutritious meal', 'Visualize yourself calmly completing the exam'], affirmation: 'I am prepared and I trust myself.', exercise: 'Guided visualization: imagine success in detail.' },
      { dayNumber: 7, title: 'You\'ve got this', tasks: ['Review your key notes one last time', 'Get to bed early', 'Write a kind note to yourself'], affirmation: 'I have done my best. That is enough.', exercise: 'Yoga Nidra body scan for deep rest.' },
    ],
  },
  {
    title: 'Sleep Recovery',
    category: 'sleep_recovery',
    description: 'A 7-day program to reset your sleep patterns and improve sleep quality naturally.',
    emoji: '🌙',
    durationDays: 7,
    targetSeverity: ['mild', 'moderate'],
    days: [
      { dayNumber: 1, title: 'Understand your sleep', tasks: ['Track what time you slept and woke up', 'Avoid caffeine after 3pm today', 'Note what thoughts keep you awake'], affirmation: 'My body knows how to rest.', exercise: '4-7-8 breathing: inhale 4s, hold 7s, exhale 8s.' },
      { dayNumber: 2, title: 'Create a wind-down routine', tasks: ['Dim lights 1 hour before bed', 'No screens 30 minutes before sleep', 'Read or listen to calm music instead'], affirmation: 'I give myself permission to rest.', exercise: 'Progressive muscle relaxation starting from toes.' },
      { dayNumber: 3, title: 'Clear your mind', tasks: ['Write a "worry dump" before bed', 'Set tomorrow\'s top 3 tasks tonight', 'Keep your bedroom cool and dark'], affirmation: 'I release the day and welcome rest.', exercise: 'Yoga Nidra body scan (10 minutes).' },
      { dayNumber: 4, title: 'Move your body', tasks: ['Take a 20-minute walk today', 'Avoid naps longer than 20 minutes', 'Eat dinner at least 2 hours before bed'], affirmation: 'Movement helps me sleep better.', exercise: 'Gentle stretching before bed.' },
      { dayNumber: 5, title: 'Consistent timing', tasks: ['Wake up at the same time as yesterday', 'Get sunlight in the morning', 'Avoid lying in bed awake for more than 20 minutes'], affirmation: 'My sleep rhythm is rebuilding.', exercise: 'Box breathing if you wake up at night.' },
      { dayNumber: 6, title: 'Gratitude before sleep', tasks: ['Write 3 things you are grateful for', 'Avoid stressful conversations at night', 'Use a sleep mask or earplugs if needed'], affirmation: 'I am safe and at peace.', exercise: 'Guided meditation: counting breaths from 10 to 1.' },
      { dayNumber: 7, title: 'Celebrate your progress', tasks: ['Compare your sleep this week to last week', 'Continue your wind-down routine', 'Share your progress with someone you trust'], affirmation: 'I am building healthy sleep habits.', exercise: 'Pranayama: Nadi Shodhana for 5 minutes.' },
    ],
  },
  {
    title: 'Anxiety Stabilizer',
    category: 'anxiety_stabilizer',
    description: 'A 7-day program with evidence-based techniques to reduce anxiety and build calm.',
    emoji: '💙',
    durationDays: 7,
    targetSeverity: ['mild', 'moderate', 'severe'],
    days: [
      { dayNumber: 1, title: 'Name it to tame it', tasks: ['Write down what you are anxious about', 'Rate your anxiety 1-10 right now', 'Do one grounding exercise'], affirmation: 'Naming my feelings gives me power over them.', exercise: '5-4-3-2-1 grounding: 5 things you see, 4 hear, 3 touch, 2 smell, 1 taste.' },
      { dayNumber: 2, title: 'Breathe through it', tasks: ['Practice box breathing 3 times today', 'Notice when your body tenses up', 'Take a 10-minute walk outside'], affirmation: 'My breath is always with me.', exercise: 'Box breathing every time you feel anxious today.' },
      { dayNumber: 3, title: 'Challenge anxious thoughts', tasks: ['Write one anxious thought', 'Ask: Is this thought a fact or a fear?', 'Write a more balanced version of the thought'], affirmation: 'My thoughts are not facts.', exercise: 'Journaling: What is the worst that could happen? How likely is it?' },
      { dayNumber: 4, title: 'Move the anxiety out', tasks: ['Do 20 minutes of physical activity', 'Dance, walk, or stretch — anything that moves your body', 'Notice how you feel after'], affirmation: 'Movement releases what words cannot.', exercise: 'Shaking exercise: shake your hands and arms for 2 minutes to release tension.' },
      { dayNumber: 5, title: 'Limit anxiety triggers', tasks: ['Reduce news/social media by 50% today', 'Eat regular meals — hunger worsens anxiety', 'Spend 10 minutes in nature or near a window'], affirmation: 'I protect my peace.', exercise: 'Anulom Vilom for 10 minutes.' },
      { dayNumber: 6, title: 'Connect with others', tasks: ['Talk to one person you trust today', 'Share one thing you are feeling', 'Ask for support if you need it'], affirmation: 'I am not alone in this.', exercise: 'Loving-kindness meditation: send kindness to yourself and others.' },
      { dayNumber: 7, title: 'Build your toolkit', tasks: ['List 5 things that help your anxiety', 'Plan to use one technique this week', 'Celebrate how far you have come'], affirmation: 'I have tools. I have strength. I am okay.', exercise: 'Full body progressive relaxation.' },
    ],
  },
  {
    title: 'Burnout Recovery',
    category: 'burnout_recovery',
    description: 'A 7-day program to recover from burnout, restore energy, and rebuild motivation.',
    emoji: '🔥',
    durationDays: 7,
    targetSeverity: ['moderate', 'severe'],
    days: [
      { dayNumber: 1, title: 'Acknowledge the burnout', tasks: ['Write how burnout is affecting you', 'Identify the top 3 drains on your energy', 'Do absolutely nothing for 30 minutes today'], affirmation: 'Rest is not laziness. It is recovery.', exercise: 'Sit quietly for 10 minutes. No phone, no tasks.' },
      { dayNumber: 2, title: 'Reduce the load', tasks: ['Say no to one non-essential task today', 'Delegate or postpone one responsibility', 'Sleep 30 minutes more than usual'], affirmation: 'I give myself permission to do less.', exercise: 'Yoga Nidra for deep rest.' },
      { dayNumber: 3, title: 'Reconnect with joy', tasks: ['Do one thing you used to enjoy', 'Spend time in nature for 20 minutes', 'Eat a meal you love'], affirmation: 'Joy is not a reward. It is a necessity.', exercise: 'Gratitude journaling: 5 small things that brought you joy today.' },
      { dayNumber: 4, title: 'Nourish your body', tasks: ['Drink 8 glasses of water', 'Eat 3 proper meals', 'Move your body gently for 20 minutes'], affirmation: 'My body deserves care.', exercise: 'Gentle yoga or stretching for 15 minutes.' },
      { dayNumber: 5, title: 'Set boundaries', tasks: ['Identify one boundary you need to set', 'Practice saying: "I can\'t take that on right now"', 'Protect 1 hour of personal time today'], affirmation: 'Boundaries are an act of self-respect.', exercise: 'Journaling: What would I do if I had no obligations today?' },
      { dayNumber: 6, title: 'Reconnect with purpose', tasks: ['Write why you started what you are doing', 'List 3 things you are proud of', 'Talk to someone who energizes you'], affirmation: 'My purpose is worth protecting.', exercise: 'Visualization: imagine your ideal day 6 months from now.' },
      { dayNumber: 7, title: 'Sustainable pace', tasks: ['Create a simple weekly schedule with rest built in', 'Commit to one self-care habit going forward', 'Celebrate your recovery journey'], affirmation: 'I am rebuilding, one day at a time.', exercise: 'Pranayama: Bhramari (humming bee breath) for calm.' },
    ],
  },
  {
    title: 'Daily Calm Routine',
    category: 'daily_calm',
    description: 'A 7-day program to build a daily mindfulness and calm routine for ongoing wellbeing.',
    emoji: '✨',
    durationDays: 7,
    targetSeverity: ['minimal', 'mild'],
    days: [
      { dayNumber: 1, title: 'Morning intention', tasks: ['Set one intention for the day', 'Take 5 deep breaths before checking your phone', 'Write one thing you are looking forward to'], affirmation: 'Today I choose calm.', exercise: 'Box breathing for 3 minutes upon waking.' },
      { dayNumber: 2, title: 'Mindful moments', tasks: ['Eat one meal without distractions', 'Take a 10-minute mindful walk', 'Notice 5 beautiful things around you'], affirmation: 'I am present in this moment.', exercise: 'Body scan meditation for 10 minutes.' },
      { dayNumber: 3, title: 'Gratitude practice', tasks: ['Write 3 things you are grateful for', 'Tell someone you appreciate them', 'Reflect on one good thing that happened today'], affirmation: 'Gratitude opens my heart.', exercise: 'Loving-kindness meditation.' },
      { dayNumber: 4, title: 'Digital detox hour', tasks: ['Take 1 hour away from all screens', 'Read, draw, or spend time in nature', 'Notice how you feel without your phone'], affirmation: 'I am more than my screen time.', exercise: 'Anulom Vilom for 10 minutes.' },
      { dayNumber: 5, title: 'Connect with your body', tasks: ['Stretch for 10 minutes in the morning', 'Notice where you hold tension', 'Drink enough water today'], affirmation: 'My body is my home.', exercise: 'Progressive muscle relaxation.' },
      { dayNumber: 6, title: 'Evening reflection', tasks: ['Write 3 wins from today (big or small)', 'Forgive yourself for one mistake', 'Plan tomorrow\'s top priority'], affirmation: 'I end each day with kindness toward myself.', exercise: 'Yoga Nidra before sleep.' },
      { dayNumber: 7, title: 'Celebrate your practice', tasks: ['Review your week of calm', 'Choose one habit to continue', 'Share your experience with someone'], affirmation: 'I am building a life of peace.', exercise: 'Om chanting for 5 minutes.' },
    ],
  },
];

async function seedPrograms() {
  await connectDB();
  const mongoose = require('mongoose');
  let attempts = 0;
  while (mongoose.connection.readyState !== 1 && attempts < 20) {
    await new Promise(r => setTimeout(r, 500));
    attempts++;
  }

  const existing = await RecoveryProgram.countDocuments();
  if (existing > 0) {
    console.log(`✅ Programs already seeded (${existing} found). Skipping.`);
    process.exit(0);
  }

  await RecoveryProgram.insertMany(PROGRAMS);
  console.log(`✅ Seeded ${PROGRAMS.length} recovery programs.`);
  process.exit(0);
}

seedPrograms().catch(err => { console.error(err); process.exit(1); });
