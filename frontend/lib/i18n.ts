// Multi-language UI translations for MindGuard AI
// Supports: English (en), Hindi (hi), Marathi (mr)

type Lang = "en" | "hi" | "mr";

const translations: Record<string, Record<Lang, string>> = {
  // Navigation
  "nav.dashboard":    { en: "Dashboard",    hi: "डैशबोर्ड",    mr: "डॅशबोर्ड" },
  "nav.chat":         { en: "Chat",          hi: "चैट",          mr: "चॅट" },
  "nav.journal":      { en: "Journal",       hi: "जर्नल",        mr: "जर्नल" },
  "nav.assessment":   { en: "Assessment",    hi: "मूल्यांकन",    mr: "मूल्यांकन" },
  "nav.sessions":     { en: "My Sessions",   hi: "मेरे सत्र",    mr: "माझे सत्र" },
  "nav.more":         { en: "More",          hi: "अधिक",         mr: "अधिक" },
  "nav.signIn":       { en: "Sign In",       hi: "साइन इन",      mr: "साइन इन" },
  "nav.getStarted":   { en: "Get Started",   hi: "शुरू करें",    mr: "सुरू करा" },
  "nav.login":        { en: "Sign In",       hi: "साइन इन",      mr: "साइन इन" },
  "nav.logout":       { en: "Logout",        hi: "लॉगआउट",       mr: "लॉगआउट" },

  // Dashboard
  "dash.greeting.morning":   { en: "Good morning",   hi: "सुप्रभात",      mr: "शुभ सकाळ" },
  "dash.greeting.afternoon": { en: "Good afternoon", hi: "नमस्ते",         mr: "नमस्कार" },
  "dash.greeting.evening":   { en: "Good evening",   hi: "शुभ संध्या",    mr: "शुभ संध्याकाळ" },
  "dash.wellness":    { en: "Wellness Score",  hi: "वेलनेस स्कोर",  mr: "वेलनेस स्कोर" },
  "dash.streak":      { en: "day streak",      hi: "दिन की स्ट्रीक", mr: "दिवसांची स्ट्रीक" },

  // Chat
  "chat.placeholder": { en: "Type your message...", hi: "अपना संदेश लिखें...", mr: "तुमचा संदेश लिहा..." },
  "chat.send":        { en: "Send",                 hi: "भेजें",               mr: "पाठवा" },
  "chat.voice":       { en: "Voice",                hi: "आवाज़",               mr: "आवाज" },
  "chat.limitHit":    { en: "Daily limit reached",  hi: "दैनिक सीमा पूरी हुई", mr: "दैनिक मर्यादा संपली" },

  // Mood
  "mood.howFeeling":  { en: "How are you feeling?", hi: "आप कैसा महसूस कर रहे हैं?", mr: "तुम्हाला कसे वाटत आहे?" },
  "mood.logMood":     { en: "Log Mood",              hi: "मूड लॉग करें",              mr: "मूड नोंदवा" },
  "mood.logged":      { en: "Mood logged for today", hi: "आज का मूड लॉग हो गया",      mr: "आजचा मूड नोंदवला" },
  "mood.sleep":       { en: "Sleep hours",           hi: "नींद के घंटे",              mr: "झोपेचे तास" },

  // Assessment
  "assess.title":     { en: "Mental Health Assessment", hi: "मानसिक स्वास्थ्य मूल्यांकन", mr: "मानसिक आरोग्य मूल्यांकन" },
  "assess.intro":     { en: "Comprehensive screening — PHQ-9, GAD-7, Stress, Sleep & Burnout. Takes about 8 minutes. Completely private.", hi: "व्यापक जांच — PHQ-9, GAD-7, तनाव, नींद और बर्नआउट। लगभग 8 मिनट लगते हैं। पूरी तरह निजी।", mr: "सर्वसमावेशक तपासणी — PHQ-9, GAD-7, ताण, झोप आणि बर्नआउट. सुमारे 8 मिनिटे लागतात. पूर्णपणे खाजगी." },
  "assess.start":     { en: "Start Assessment",  hi: "मूल्यांकन शुरू करें", mr: "मूल्यांकन सुरू करा" },
  "assess.next":      { en: "Next",              hi: "अगला",                mr: "पुढे" },
  "assess.back":      { en: "Back",              hi: "वापस",                mr: "मागे" },
  "assess.results":   { en: "See Results",       hi: "परिणाम देखें",        mr: "निकाल पहा" },
  "assess.saving":    { en: "Saving...",         hi: "सहेज रहे हैं...",     mr: "जतन होत आहे..." },
  "assess.complete":  { en: "complete",          hi: "पूर्ण",               mr: "पूर्ण" },
  "assess.fortnight": { en: "Over the last 2 weeks, how often have you been bothered by:", hi: "पिछले 2 हफ्तों में, आप कितनी बार इससे परेशान हुए:", mr: "गेल्या 2 आठवड्यांत, तुम्हाला किती वेळा त्रास झाला:" },

  // Bookings
  "book.upcoming":    { en: "Upcoming",          hi: "आगामी",               mr: "येणारे" },
  "book.completed":   { en: "Completed",         hi: "पूर्ण",               mr: "पूर्ण" },
  "book.cancelled":   { en: "Cancelled",         hi: "रद्द",                mr: "रद्द" },
  "book.join":        { en: "Join",              hi: "जुड़ें",              mr: "सामील व्हा" },
  "book.cancel":      { en: "Cancel",            hi: "रद्द करें",           mr: "रद्द करा" },
  "book.reschedule":  { en: "Reschedule",        hi: "पुनर्निर्धारित करें", mr: "पुनर्निर्धारित करा" },
  "book.bookSession": { en: "Book a Session",    hi: "सत्र बुक करें",       mr: "सत्र बुक करा" },
  "book.selectDate":  { en: "Select Date",       hi: "तारीख चुनें",         mr: "तारीख निवडा" },
  "book.selectTime":  { en: "Available Slots",   hi: "उपलब्ध स्लॉट",       mr: "उपलब्ध स्लॉट" },
  "book.duration":    { en: "Duration",          hi: "अवधि",                mr: "कालावधी" },
  "book.mode":        { en: "Session Mode",      hi: "सत्र मोड",            mr: "सत्र मोड" },
  "book.review":      { en: "Review Booking",    hi: "बुकिंग की समीक्षा",   mr: "बुकिंग तपासा" },
  "book.payment":     { en: "Payment",           hi: "भुगतान",              mr: "पेमेंट" },
  "book.confirmed":   { en: "Session Booked!",   hi: "सत्र बुक हो गया!",   mr: "सत्र बुक झाले!" },
  "book.followUp":    { en: "Book Follow-up",    hi: "फॉलो-अप बुक करें",    mr: "फॉलो-अप बुक करा" },
  "book.noSlots":     { en: "No slots available for this date.", hi: "इस तारीख के लिए कोई स्लॉट उपलब्ध नहीं।", mr: "या तारखेसाठी कोणतेही स्लॉट उपलब्ध नाहीत." },

  // Forum
  "forum.title":      { en: "Community Forum",   hi: "सामुदायिक फोरम",     mr: "समुदाय फोरम" },
  "forum.subtitle":   { en: "Anonymous sharing. Be kind. You're not alone.", hi: "गुमनाम साझाकरण। दयालु रहें। आप अकेले नहीं हैं।", mr: "अनामिक सामायिकरण. दयाळू व्हा. तुम्ही एकटे नाही." },
  "forum.share":      { en: "Share something",   hi: "कुछ साझा करें",      mr: "काहीतरी शेअर करा" },
  "forum.placeholder":{ en: "Share what's on your mind anonymously...", hi: "गुमनाम रूप से अपने मन की बात साझा करें...", mr: "तुमच्या मनातील गोष्टी अनामिकपणे शेअर करा..." },
  "forum.post":       { en: "Share Anonymously", hi: "गुमनाम साझा करें",   mr: "अनामिकपणे शेअर करा" },
  "forum.posting":    { en: "Posting...",        hi: "पोस्ट हो रहा है...", mr: "पोस्ट होत आहे..." },
  "forum.search":     { en: "Search posts...",   hi: "पोस्ट खोजें...",     mr: "पोस्ट शोधा..." },
  "forum.guidelines": { en: "Community Guidelines", hi: "सामुदायिक दिशानिर्देश", mr: "समुदाय मार्गदर्शक तत्त्वे" },
  "forum.noPost":     { en: "No posts yet. Be the first to share.", hi: "अभी कोई पोस्ट नहीं। पहले साझा करें।", mr: "अद्याप कोणतीही पोस्ट नाही. प्रथम शेअर करा." },
  "forum.comment":    { en: "Add a supportive comment...", hi: "एक सहायक टिप्पणी जोड़ें...", mr: "एक सहाय्यक टिप्पणी जोडा..." },

  // Journal
  "journal.title":    { en: "My Journal",        hi: "मेरी डायरी",         mr: "माझी डायरी" },
  "journal.new":      { en: "New Entry",         hi: "नई प्रविष्टि",       mr: "नवीन नोंद" },
  "journal.search":   { en: "Search entries...", hi: "प्रविष्टियां खोजें...", mr: "नोंदी शोधा..." },
  "journal.empty":    { en: "No journal entries yet.", hi: "अभी कोई जर्नल प्रविष्टि नहीं।", mr: "अद्याप कोणत्याही जर्नल नोंदी नाहीत." },
  "journal.save":     { en: "Save Entry",        hi: "प्रविष्टि सहेजें",   mr: "नोंद जतन करा" },
  "journal.delete":   { en: "Delete",            hi: "हटाएं",              mr: "हटवा" },

  // Common
  "common.save":      { en: "Save",              hi: "सहेजें",              mr: "जतन करा" },
  "common.cancel":    { en: "Cancel",            hi: "रद्द करें",           mr: "रद्द करा" },
  "common.delete":    { en: "Delete",            hi: "हटाएं",               mr: "हटवा" },
  "common.edit":      { en: "Edit",              hi: "संपादित करें",        mr: "संपादित करा" },
  "common.back":      { en: "Back",              hi: "वापस",                mr: "मागे" },
  "common.next":      { en: "Next",              hi: "अगला",                mr: "पुढे" },
  "common.submit":    { en: "Submit",            hi: "जमा करें",            mr: "सबमिट करा" },
  "common.loading":   { en: "Loading...",        hi: "लोड हो रहा है...",    mr: "लोड होत आहे..." },
  "common.error":     { en: "Something went wrong", hi: "कुछ गलत हुआ",     mr: "काहीतरी चुकले" },
  "common.retry":     { en: "Try Again",         hi: "फिर कोशिश करें",      mr: "पुन्हा प्रयत्न करा" },
  "common.noData":    { en: "No data yet",       hi: "अभी कोई डेटा नहीं",   mr: "अद्याप डेटा नाही" },

  // Settings
  "settings.title":   { en: "Settings & Privacy", hi: "सेटिंग्स और गोपनीयता", mr: "सेटिंग्ज आणि गोपनीयता" },
  "settings.email":   { en: "Email for Notifications", hi: "सूचनाओं के लिए ईमेल", mr: "सूचनांसाठी ईमेल" },
  "settings.delete":  { en: "Delete Account",    hi: "खाता हटाएं",          mr: "खाते हटवा" },
  "settings.export":  { en: "Export Your Data",  hi: "अपना डेटा निर्यात करें", mr: "तुमचा डेटा निर्यात करा" },
  "settings.emergency": { en: "Emergency Contact", hi: "आपातकालीन संपर्क",   mr: "आपत्कालीन संपर्क" },
  "settings.notif":   { en: "Notification Preferences", hi: "सूचना प्राथमिकताएं", mr: "सूचना प्राधान्ये" },
  "settings.privacy": { en: "Your Privacy",      hi: "आपकी गोपनीयता",       mr: "तुमची गोपनीयता" },
  "settings.sub":     { en: "Subscription",      hi: "सदस्यता",             mr: "सदस्यता" },

  // Progress
  "progress.title":   { en: "My Journey",        hi: "मेरी यात्रा",         mr: "माझा प्रवास" },
  "progress.sessions":{ en: "Sessions",          hi: "सत्र",                mr: "सत्र" },
  "progress.mood":    { en: "Mood",              hi: "मूड",                 mr: "मूड" },
  "progress.assess":  { en: "Assessments",       hi: "मूल्यांकन",           mr: "मूल्यांकन" },
  "progress.overview":{ en: "Overview",          hi: "अवलोकन",              mr: "विहंगावलोकन" },
  "progress.followup":{ en: "Book Follow-up",    hi: "फॉलो-अप बुक करें",    mr: "फॉलो-अप बुक करा" },
  "progress.download":{ en: "Download Report",   hi: "रिपोर्ट डाउनलोड करें", mr: "अहवाल डाउनलोड करा" },

  // Programs
  "program.continue": { en: "Continue",          hi: "जारी रखें",           mr: "सुरू ठेवा" },
  "program.complete": { en: "Complete Day",       hi: "दिन पूरा करें",       mr: "दिवस पूर्ण करा" },
  "program.completed":{ en: "Program Completed!", hi: "कार्यक्रम पूरा हुआ!", mr: "कार्यक्रम पूर्ण झाला!" },

  // Care Path
  "carepath.title":   { en: "Your Care Path",    hi: "आपका देखभाल पथ",     mr: "तुमचा काळजी मार्ग" },
  "carepath.generate":{ en: "Generate New",      hi: "नया बनाएं",           mr: "नवीन तयार करा" },

  // Doctors / Therapists
  "doctors.title":    { en: "Find a Therapist",  hi: "थेरेपिस्ट खोजें",    mr: "थेरपिस्ट शोधा" },
  "doctors.filter":   { en: "Filter",            hi: "फ़िल्टर",             mr: "फिल्टर" },
  "doctors.book":     { en: "Book Session",      hi: "सत्र बुक करें",       mr: "सत्र बुक करा" },
  "doctors.noResult": { en: "No therapists found.", hi: "कोई थेरेपिस्ट नहीं मिला।", mr: "कोणताही थेरपिस्ट सापडला नाही." },
  "doctors.verified": { en: "Verified",          hi: "सत्यापित",            mr: "सत्यापित" },

  // Notifications
  "notif.title":      { en: "Notifications",     hi: "सूचनाएं",             mr: "सूचना" },
  "notif.empty":      { en: "No notifications yet.", hi: "अभी कोई सूचना नहीं।", mr: "अद्याप कोणत्याही सूचना नाहीत." },
  "notif.markRead":   { en: "Mark all read",     hi: "सभी पढ़ा हुआ मार्क करें", mr: "सर्व वाचले म्हणून चिन्हांकित करा" },

  // Groups
  "groups.title":     { en: "Peer Support Groups", hi: "पीयर सपोर्ट ग्रुप्स", mr: "पीअर सपोर्ट गट" },
  "groups.join":      { en: "Join room →",       hi: "रूम में जुड़ें →",    mr: "रूममध्ये सामील व्हा →" },
  "groups.share":     { en: "Share something gently...", hi: "कुछ साझा करें...", mr: "काहीतरी शेअर करा..." },

  // Meditation
  "meditate.title":   { en: "Guided Meditation", hi: "निर्देशित ध्यान",    mr: "मार्गदर्शित ध्यान" },
  "meditate.start":   { en: "Start →",           hi: "शुरू करें →",         mr: "सुरू करा →" },
  "meditate.pause":   { en: "Pause",             hi: "रोकें",               mr: "थांबवा" },
  "meditate.resume":  { en: "Resume",            hi: "जारी रखें",           mr: "पुन्हा सुरू करा" },
  "meditate.end":     { en: "End",               hi: "समाप्त करें",         mr: "संपवा" },
  "meditate.done":    { en: "Session complete! Well done. 💙", hi: "सत्र पूरा हुआ! शाबाश। 💙", mr: "सत्र पूर्ण झाले! शाब्बास. 💙" },

  // Vent
  "vent.title":       { en: "Vent Space",        hi: "वेंट स्पेस",          mr: "व्हेंट स्पेस" },
  "vent.subtitle":    { en: "No advice. No judgment. Just say what's on your mind.", hi: "कोई सलाह नहीं। कोई निर्णय नहीं। बस मन की बात कहो।", mr: "कोणताही सल्ला नाही. कोणताही निर्णय नाही. मनातील गोष्ट सांगा." },
  "vent.placeholder": { en: "Just say it...",    hi: "बस कह दो...",         mr: "फक्त सांगा..." },

  // Profile
  "profile.title":    { en: "My Profile",        hi: "मेरी प्रोफ़ाइल",      mr: "माझी प्रोफाइल" },
  "profile.save":     { en: "Save Profile",      hi: "प्रोफ़ाइल सहेजें",    mr: "प्रोफाइल जतन करा" },
  "profile.avatar":   { en: "Choose Avatar",     hi: "अवतार चुनें",         mr: "अवतार निवडा" },

  // Doctor
  "doctor.dashboard": { en: "Doctor Dashboard",  hi: "डॉक्टर डैशबोर्ड",    mr: "डॉक्टर डॅशबोर्ड" },
  "doctor.verified":  { en: "Verified",          hi: "सत्यापित",            mr: "सत्यापित" },
  "doctor.pending":   { en: "Pending Review",    hi: "समीक्षा लंबित",       mr: "पुनरावलोकन प्रलंबित" },
};

export function t(key: string, lang: Lang = "en"): string {
  return translations[key]?.[lang] ?? translations[key]?.["en"] ?? key;
}

export type { Lang };
