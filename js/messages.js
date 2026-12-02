'use strict';
const Msg = {
  g: {
    start: ["Great start!", "One step at a time.", "You've got this!", "Here we go!", "Off to a good start.", "Showing up is half the work.", "Let's make it count.", "Focus mode: on.", "Small start, big difference.", "Nice, you've begun!", "The hardest part is starting, and you did it.", "Keep that momentum going.", "Deep breath, steady pace.", "You're on your way.", "Time to shine.", "Progress begins now.", "Let's get into it.", "Look at you, getting going!", "One percent better, starting now.", "Clear mind, steady hands."],
    completed: ["Nice work!", "One more done!", "That's the spirit!", "Checked off. Well done!", "You did it!", "Another win!", "Steady progress, great job.", "That one's finished. Proud of you.", "Done and dusted.", "Excellent follow-through.", "Keep stacking those wins.", "One percent better again.", "Boom, completed!", "That's how it's done.", "Smooth finish!", "You earned a moment to smile.", "Discipline looks good on you.", "Great effort!", "Task conquered.", "Look how far you've come today.", "Quality work, well finished.", "You kept your word to yourself.", "Another brick in the wall.", "Finished strong!"],
    thumbs: ["You're on a roll!", "Great job, keep it up!", "Strong progress today!", "You're doing really well.", "Momentum is on your side.", "Most of the day is already in your pocket.", "Looking good, keep going!", "Solid day in the making.", "You're closing in on a great day.", "Nice pace, don't stop now.", "Thumbs up from me!", "Your effort is showing.", "The finish line is in sight.", "You're ahead of the game.", "Wonderful progress.", "Keep this energy going!", "You're making it happen.", "Almost there, stay with it.", "Impressive consistency.", "Today is going well."],
    perfect: ["100%! A perfect day!", "Everything done. Amazing!", "Full circle, you did it all!", "Perfect score today!", "Celebrate this one, you earned it!", "Not one session left. Wow!", "A flawless day!", "You finished everything!", "Total win today!", "Hats off to you!", "100% and counting!", "What a day! Everything done.", "You crushed it!", "All done. Enjoy the rest of your day.", "Complete circle, complete focus.", "Champion move today!"],
    pause: ["Rest is part of the plan.", "Pick it up when you're ready.", "A pause is not a stop.", "It's okay, you can come back to it.", "Listen to your pace.", "Paused, not forgotten.", "Take a breath, then reschedule.", "Even good plans bend.", "No guilt, just a new plan.", "Edit it in the Task tab when ready.", "Taking a break is smart too.", "You decide when to pick it up again.", "Small pause, big comeback.", "Be kind to yourself.", "Pause noted. Keep going with the rest.", "Plans change, you adapt."],
    drop: ["Letting go is a choice too.", "Focus on what's left.", "Fewer tasks, clearer path.", "It's fine to change course.", "Dropped. On to the next.", "Clearing space for what matters.", "Good call, protect your energy.", "Not everything needs to be done.", "A lighter list ahead.", "Smart prioritizing.", "Decision made. Moving on!", "Release it and keep going.", "Your list, your rules.", "Eyes on what matters most."],
    undo: ["No worries, fixed!", "All set again.", "Back to where you were.", "Undone, no harm done.", "Quick fix, all good.", "Mistakes happen. Fixed!", "Rewind complete.", "Reset and ready.", "Back on track.", "That's sorted.", "Easy as that, undone.", "No problem at all."],
    morning: ["Fresh day, fresh start!", "Let's make today count.", "Good to see you. Ready?", "A new day, a new chance.", "Small steps today, big results later.", "One percent better today.", "Today is yours.", "Rise and shine, you've got plans!", "Let's build today, one session at a time.", "New day, clean slate.", "Your goals missed you. Let's go!", "Make today a little better than yesterday.", "Start small, finish strong.", "Today's progress starts now.", "Hello again! Let's get moving.", "Every day counts. Let's begin.", "Another chance to grow.", "Let's make it a good one.", "Ready when you are.", "The day is wide open.", "Show up today, you'll thank yourself later.", "Good things happen with steady steps."],
    sad: ["Tomorrow is a new chance.", "Not every day is perfect, and that's okay.", "You showed up, and that matters.", "Rest up, tomorrow we try again.", "One tough day doesn't define you.", "Be kind to yourself tonight.", "Progress isn't a straight line.", "Tomorrow, one small step at a time.", "It's okay. Reset and begin again.", "Even a little progress counts.", "You're still moving forward.", "Better days are ahead.", "Take a breath. Tomorrow is yours.", "Don't be hard on yourself.", "Every comeback starts with one step.", "A slow day is still a day you tried.", "Let's plan a lighter tomorrow.", "You've got what it takes. Try again tomorrow."],
    goal: ["A big win. Goal reached!", "Goal completed. Be proud!", "Long-term effort pays off!", "You made it happen!", "Dream turned into done.", "What an achievement!", "That goal is yours now.", "Huge milestone, well done!", "Patience and effort, rewarded.", "Goal complete. Time to celebrate!", "You did what you set out to do.", "Another goal in the books!"],
    empty: ["No sessions today. Tap Task to add one.", "Create your first task to begin.", "A blank day. Add a task when you're ready.", "Nothing scheduled yet. Plan something small.", "Start with one small task.", "Your day is open. Add a task to get going."]
  },
  total() { return Object.values(Msg.g).reduce((a, b) => a + b.length, 0); },
  // Shuffled bag per group: nothing repeats until the whole group has been shown.
  pick(name) {
    const arr = Msg.g[name];
    const bags = S.meta.bags;
    let guard = 0, m;
    do {
      let b = bags[name];
      if (!b || !b.length) {
        b = arr.map((_, i) => i);
        for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
        bags[name] = b;
      }
      m = arr[b.pop()];
      guard++;
    } while ((m === S.meta.last || (name === 'morning' && m === S.meta.lastMorning)) && guard < 6);
    S.meta.last = m;
    if (name === 'morning') S.meta.lastMorning = m;
    return m;
  }
};
