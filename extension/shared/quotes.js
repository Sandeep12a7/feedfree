// Built-in cards shown where the feed was.
//
// Quotes are either written for FeedFree (source "FeedFree") or public domain:
// authors who died long ago, quoted from original English or from translations
// published before 1929 (Long's Marcus Aurelius and Epictetus, Gummere's Seneca,
// Legge's Lao Tzu, the King James Bible). Popular misattributions are left out.
//
// IDs are stable: settings store favourites and hidden quotes by ID. Add new
// entries with new IDs; never reuse one.
//
// Quote categories: vibes (FeedFree's own lines), time, focus, calm, outside.
globalThis.FEEDFREE_QUOTES = [
  // ---------------------------------------------------------------- vibes (FeedFree)
  { id: 1, category: "vibes", text: "The feed is gone. What did you come here to do?", source: "FeedFree" },
  { id: 2, category: "vibes", text: "Nothing new is happening here. Something might be happening where you are.", source: "FeedFree" },
  { id: 3, category: "vibes", text: "You opened this for a reason. Was it the feed?", source: "FeedFree" },
  { id: 12, category: "vibes", text: "POV: you opened this tab on autopilot.", source: "FeedFree" },
  { id: 13, category: "vibes", text: "Plot twist: the main character closes the app.", source: "FeedFree" },
  { id: 14, category: "vibes", text: "Doomscrolling has left the chat.", source: "FeedFree" },
  { id: 15, category: "vibes", text: "The algorithm misses you. Let it.", source: "FeedFree" },
  { id: 16, category: "vibes", text: "Your thumb deserves a day off.", source: "FeedFree" },
  { id: 17, category: "vibes", text: "Unpopular opinion: real life has better graphics.", source: "FeedFree" },
  { id: 18, category: "vibes", text: "Ok but what if you just… didn't?", source: "FeedFree" },
  { id: 19, category: "vibes", text: "Brain rot: cancelled. Brain growth: loading.", source: "FeedFree" },
  { id: 20, category: "vibes", text: "Main character energy isn't found in a feed.", source: "FeedFree" },
  { id: 21, category: "vibes", text: "Refreshing won't make it better. A walk might.", source: "FeedFree" },
  { id: 22, category: "vibes", text: "Five minutes of scrolling becomes fifty. Ask us how we know.", source: "FeedFree" },
  { id: 23, category: "vibes", text: "If it's important, someone will text you.", source: "FeedFree" },
  { id: 24, category: "vibes", text: "Swipe less. Live more.", source: "FeedFree" },
  { id: 25, category: "vibes", text: "Stop watching other people's highlight reels. Go film yours.", source: "FeedFree" },
  { id: 26, category: "vibes", text: "Every no to the feed is a yes to something else.", source: "FeedFree" },
  { id: 27, category: "vibes", text: "The feed will survive without you. Will your goals?", source: "FeedFree" },
  { id: 28, category: "vibes", text: "Your attention is the most valuable thing you own. Spend it on purpose.", source: "FeedFree" },
  { id: 29, category: "vibes", text: "Today's vibe: offline and unbothered.", source: "FeedFree" },
  { id: 30, category: "vibes", text: "Bored is good. Bored is where ideas start.", source: "FeedFree" },
  { id: 31, category: "vibes", text: "This tab is a quiet room now. Use it.", source: "FeedFree" },
  { id: 32, category: "vibes", text: "Be curious, not scrolly.", source: "FeedFree" },
  { id: 33, category: "vibes", text: "Unfollow the urge.", source: "FeedFree" },
  { id: 34, category: "vibes", text: "Your future self just said thanks.", source: "FeedFree" },
  { id: 35, category: "vibes", text: "Imagine what you could build with the next hour.", source: "FeedFree" },
  { id: 36, category: "vibes", text: "Message a friend instead of watching strangers.", source: "FeedFree" },
  { id: 37, category: "vibes", text: "Life's too short for an endless page.", source: "FeedFree" },
  { id: 38, category: "vibes", text: "The best content today is the stuff you make.", source: "FeedFree" },
  { id: 39, category: "vibes", text: "Low battery? Same. Go recharge offline.", source: "FeedFree" },
  { id: 40, category: "vibes", text: "No infinite scroll. Just infinite potential. Cringe, but true.", source: "FeedFree" },
  { id: 41, category: "vibes", text: "You don't need another video. You need a glass of water.", source: "FeedFree" },
  { id: 42, category: "vibes", text: "Hot take: the thing you're avoiding takes ten minutes.", source: "FeedFree" },
  { id: 43, category: "vibes", text: "Rest is productive. Scrolling is not rest.", source: "FeedFree" },
  { id: 44, category: "vibes", text: "Close the tab. Open a book. Feel smug.", source: "FeedFree" },
  { id: 45, category: "vibes", text: "Nobody on their deathbed wished they'd scrolled more.", source: "FeedFree" },
  { id: 46, category: "vibes", text: "Small steps still count as moving.", source: "FeedFree" },
  { id: 47, category: "vibes", text: "Be the person your future self brags about.", source: "FeedFree" },
  { id: 48, category: "vibes", text: "You've seen enough strangers' breakfasts for one lifetime.", source: "FeedFree" },
  { id: 49, category: "vibes", text: "Somewhere, your to-do list is waiting. It's not mad, just disappointed.", source: "FeedFree" },
  { id: 50, category: "vibes", text: "Go outside. The graphics are incredible and it's free.", source: "FeedFree" },
  { id: 51, category: "vibes", text: "Less input, more output.", source: "FeedFree" },
  { id: 52, category: "vibes", text: "Your brain called. It wants something real.", source: "FeedFree" },
  { id: 53, category: "vibes", text: "One thing at a time is still a thing.", source: "FeedFree" },
  { id: 54, category: "vibes", text: "Logging off is a flex.", source: "FeedFree" },
  { id: 55, category: "vibes", text: "Be honest: you were just going to check one thing.", source: "FeedFree" },
  { id: 56, category: "vibes", text: "Do it badly today. Do it better tomorrow.", source: "FeedFree" },
  { id: 57, category: "vibes", text: "The group chat can wait. The idea can't.", source: "FeedFree" },
  { id: 58, category: "vibes", text: "Not every free minute needs filling.", source: "FeedFree" },
  { id: 59, category: "vibes", text: "Hydrate. Stretch. Do the thing.", source: "FeedFree" },
  { id: 60, category: "vibes", text: "Curate your life, not your feed.", source: "FeedFree" },
  { id: 61, category: "vibes", text: "You're allowed to be unreachable for a while.", source: "FeedFree" },
  { id: 62, category: "vibes", text: "Notice what you're avoiding. That's usually the thing.", source: "FeedFree" },
  { id: 63, category: "vibes", text: "Start before you feel ready.", source: "FeedFree" },
  { id: 64, category: "vibes", text: "Make something today, even something small.", source: "FeedFree" },
  { id: 65, category: "vibes", text: "Plans > scrolls.", source: "FeedFree" },
  { id: 66, category: "vibes", text: "The urge to check passes in about a minute. Wait it out.", source: "FeedFree" },
  { id: 67, category: "vibes", text: "A quiet mind is a superpower. Protect it.", source: "FeedFree" },
  { id: 68, category: "vibes", text: "Go be a little bit legendary today.", source: "FeedFree" },
  { id: 69, category: "vibes", text: "The comment section will not miss you.", source: "FeedFree" },
  { id: 70, category: "vibes", text: "You can't scroll your way to a better day. You can walk there.", source: "FeedFree" },

  // ---------------------------------------------------------------- time
  { id: 4, category: "time", text: "Lost time is never found again.", source: "Benjamin Franklin" },
  {
    id: 5,
    category: "time",
    text: "Dost thou love life? Then do not squander time, for that's the stuff life is made of.",
    source: "Benjamin Franklin"
  },
  { id: 6, category: "time", text: "Begin at once to live, and count each separate day as a separate life.", source: "Seneca" },
  { id: 7, category: "time", text: "Time is the most valuable thing a man can spend.", source: "Theophrastus" },
  { id: 100, category: "time", text: "While we are postponing, life speeds by.", source: "Seneca" },
  { id: 101, category: "time", text: "Hold every hour in your grasp.", source: "Seneca" },
  { id: 102, category: "time", text: "Never leave that till tomorrow which you can do today.", source: "Benjamin Franklin" },
  { id: 103, category: "time", text: "As if you could kill time without injuring eternity.", source: "Henry David Thoreau" },
  { id: 104, category: "time", text: "Time is but the stream I go a-fishing in.", source: "Henry David Thoreau" },
  { id: 105, category: "time", text: "I wasted time, and now doth time waste me.", source: "William Shakespeare" },
  { id: 106, category: "time", text: "Better three hours too soon than a minute too late.", source: "William Shakespeare" },
  {
    id: 107,
    category: "time",
    text: "A man who dares to waste one hour of time has not discovered the value of life.",
    source: "Charles Darwin"
  },
  { id: 108, category: "time", text: "Forever is composed of nows.", source: "Emily Dickinson" },
  { id: 109, category: "time", text: "The years teach much which the days never know.", source: "Ralph Waldo Emerson" },
  { id: 110, category: "time", text: "To every thing there is a season.", source: "Ecclesiastes 3:1" },
  { id: 111, category: "time", text: "Seize the day, trusting as little as possible in tomorrow.", source: "Horace" },

  // ---------------------------------------------------------------- focus
  { id: 8, category: "focus", text: "Our life is frittered away by detail. Simplify, simplify.", source: "Henry David Thoreau" },
  { id: 9, category: "focus", text: "Well begun is half done.", source: "Proverb" },
  {
    id: 120,
    category: "focus",
    text: "It is not enough to be industrious; so are the ants. What are you industrious about?",
    source: "Henry David Thoreau"
  },
  { id: 121, category: "focus", text: "Well done is better than well said.", source: "Benjamin Franklin" },
  { id: 122, category: "focus", text: "First say to yourself what you would be; and then do what you have to do.", source: "Epictetus" },
  {
    id: 123,
    category: "focus",
    text: "No longer talk at all about the kind of man that a good man ought to be, but be such.",
    source: "Marcus Aurelius"
  },
  { id: 124, category: "focus", text: "The journey of a thousand li commences with a single step.", source: "Lao Tzu" },
  { id: 125, category: "focus", text: "Let us, then, be up and doing.", source: "Henry Wadsworth Longfellow" },
  { id: 126, category: "focus", text: "Finish each day and be done with it.", source: "Ralph Waldo Emerson" },
  {
    id: 127,
    category: "focus",
    text: "Why, sometimes I've believed as many as six impossible things before breakfast.",
    source: "Lewis Carroll"
  },
  { id: 128, category: "focus", text: "To live is the rarest thing in the world. Most people exist, that is all.", source: "Oscar Wilde" },

  // ---------------------------------------------------------------- calm
  { id: 10, category: "calm", text: "Write it on your heart that every day is the best day in the year.", source: "Ralph Waldo Emerson" },
  { id: 11, category: "calm", text: "Do every act of thy life as if it were the last.", source: "Marcus Aurelius" },
  { id: 130, category: "calm", text: "Nothing can bring you peace but yourself.", source: "Ralph Waldo Emerson" },
  { id: 131, category: "calm", text: "Very little is needed to make a happy life.", source: "Marcus Aurelius" },
  { id: 132, category: "calm", text: "Adopt the pace of nature: her secret is patience.", source: "Ralph Waldo Emerson" },
  { id: 133, category: "calm", text: "Love all, trust a few, do wrong to none.", source: "William Shakespeare" },
  { id: 134, category: "calm", text: "I declare after all there is no enjoyment like reading!", source: "Jane Austen" },

  // ---------------------------------------------------------------- outside
  { id: 140, category: "outside", text: "The mountains are calling and I must go.", source: "John Muir" },
  { id: 141, category: "outside", text: "In every walk with nature one receives far more than he seeks.", source: "John Muir" },
  { id: 142, category: "outside", text: "Touch grass. It's been waiting for you.", source: "FeedFree" },
  { id: 143, category: "outside", text: "The sky is live-streaming right now. No ads.", source: "FeedFree" },
  { id: 144, category: "outside", text: "Go find some sunlight. Your screen isn't it.", source: "FeedFree" },
  { id: 145, category: "outside", text: "A ten-minute walk beats an hour of scrolling. Every time.", source: "FeedFree" }
];

// Small things to do instead. Finishing one counts as a win (and a streak day).
globalThis.FEEDFREE_CHALLENGES = [
  { id: 1, text: "Drink a full glass of water. Right now. We'll wait.", source: "Quick win" },
  { id: 2, text: "Stand up and stretch for 30 seconds.", source: "Quick win" },
  { id: 3, text: "Do 10 squats. Yes, here. Yes, now.", source: "Move" },
  { id: 4, text: "Do 10 push-ups. Knees count.", source: "Move" },
  { id: 5, text: "Text someone you haven't talked to in a while.", source: "Connect" },
  { id: 6, text: "Write down one thing you're grateful for.", source: "Mind" },
  { id: 7, text: "Tidy one thing on your desk.", source: "Quick win" },
  { id: 8, text: "Step outside for two minutes. Just look around.", source: "Outside" },
  { id: 9, text: "Close five tabs you don't need.", source: "Focus" },
  { id: 10, text: "Name the one task that matters most today, then start it.", source: "Focus" },
  { id: 11, text: "Roll your shoulders ten times. Unclench your jaw.", source: "Body" },
  { id: 12, text: "Refill your water bottle.", source: "Quick win" },
  { id: 13, text: "Put your phone in another room for the next hour.", source: "Focus" },
  { id: 14, text: "Read one page of a book.", source: "Mind" },
  { id: 15, text: "Plan the first thing you'll do tomorrow.", source: "Focus" },
  { id: 16, text: "Give someone a genuine compliment today.", source: "Connect" },
  { id: 17, text: "Open a window. Fresh air hits different.", source: "Outside" },
  { id: 18, text: "Walk around the room once, slowly.", source: "Move" },
  { id: 19, text: "Write one sentence about how you feel right now.", source: "Mind" },
  { id: 20, text: "Do the two-minute task you've been putting off.", source: "Focus" },
  { id: 21, text: "Make your bed, if it isn't made.", source: "Quick win" },
  { id: 22, text: "Wash a mug. Small, satisfying, done.", source: "Quick win" },
  { id: 23, text: "Hold a plank for 20 seconds.", source: "Move" },
  { id: 24, text: "Send a voice note to a friend instead of a like.", source: "Connect" },
  { id: 25, text: "Water a plant. Or adopt one.", source: "Outside" }
];
