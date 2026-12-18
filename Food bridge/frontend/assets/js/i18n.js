/**
 * ============================================================================
 * FoodBridge Global Translation System (English, Kannada, Hindi)
 * Persists selected language in localStorage across all pages & refreshes.
 * ============================================================================
 */

(function () {
  const LANG_KEY = "foodbridge_lang";

  const TRANSLATIONS = {
    en: {
      // Top & Nav
      "nav.home": "Home",
      "nav.about": "About Us",
      "nav.how": "How It Works",
      "nav.impact": "Our Impact",
      "nav.contact": "Contact Us",
      "nav.track": "Track Donation",
      "nav.login": "Login",
      "nav.getStarted": "Get Started",
      "nav.dashboard": "Dashboard",
      "nav.profile": "My Profile",
      "nav.signOut": "Sign Out",

      // Hero
      "hero.badge": "Real Food, Real Impact",
      "hero.title": "Good Food Deserves a Second Chance.",
      "hero.subtitle": "Bridge the gap between surplus food and those in need — because no food should go to waste.",
      "hero.donateBtn": "Donate Food",
      "hero.ngoBtn": "Join as NGO",
      "hero.stat1": "Meals Shared",
      "hero.stat2": "NGOs Registered",
      "hero.stat3": "Cities Covered",

      // Why & About
      "why.title": "Why FoodBridge?",
      "why.subtitle": "A simple yet powerful way to reduce food waste and create a healthier, kinder community.",
      "why.c1.title": "Reduce Food Waste",
      "why.c1.desc": "Rescue edible surplus from restaurants, hotels, and events before it spoils.",
      "why.c2.title": "Support Communities",
      "why.c2.desc": "Deliver nutritious meals directly to shelters, orphanages, and community kitchens.",
      "why.c3.title": "Build a Sustainable Future",
      "why.c3.desc": "Cut landfill methane emissions through smart local food redistribution.",
      "why.c4.title": "Make a Real Impact",
      "why.c4.desc": "Track every meal from kitchen pickup to final community delivery.",
      "activity.title": "Recent Activity",
      "activity.empty": "No recent database activity yet. Log in as a Donor to publish the first donation!",

      "about.eyebrow": "About FoodBridge",
      "about.title": "A Community-Driven Food Rescue Network",
      "about.desc": "FoodBridge is a community-driven platform connecting food donors, NGOs, and volunteers to reduce food waste and fight hunger.",
      "about.missionTitle": "Our Mission",
      "about.missionDesc": "To build a sustainable future by ensuring that good food reaches those who need it most.",

      // How It Works
      "how.eyebrow": "Simple 3-Step Flow",
      "how.title": "How It Works",
      "how.s1.title": "1. Donate Food",
      "how.s1.desc": "Share surplus food with quantity, expiry, and pickup details.",
      "how.s2.title": "2. NGOs Receive It",
      "how.s2.desc": "Nearby verified NGOs review listings and request pickup.",
      "how.s3.title": "3. Food Reaches People",
      "how.s3.desc": "Food is collected safely and delivered to communities in need.",

      // Choose Your Portal
      "portal.title": "Choose Your Portal",
      "portal.subtitle": "Together, we can make a bigger impact. Select your role to get started.",
      "portal.donor.title": "I'm a Donor",
      "portal.donor.desc": "Have surplus food? Donate it and make a difference.",
      "portal.ngo.title": "I'm an NGO",
      "portal.ngo.desc": "Receive food donations and support your community.",
      "portal.admin.title": "I'm an Admin",
      "portal.admin.desc": "Manage users, donations, and platform activities.",
      "portal.continue": "Continue →",
      "portal.tagline": "Different roles. One goal.",

      // Rescue System
      "rescue.title": "Food Rescue Alert System",
      "rescue.desc": "No food goes to waste. If no NGO accepts within the deadline, alerts notify nearby NGOs and community fridges before expiry.",
      "rescue.st1": "1. Donor uploads food",
      "rescue.st2": "2. NGOs receive it",
      "rescue.st3": "3. No one accepts?",
      "rescue.st4": "4. Rescue options",
      "rescue.st5": "5. Expiry reached",

      // Contact & Footer
      "contact.title": "Contact Us",
      "contact.subtitle": "We'd love to hear from you! Reach out for support, partnerships, or any queries.",
      "contact.send": "Send Message",
      "footer.tagline": "Fighting hunger, one donation at a time.",

      // Auth & Dashboards
      "auth.donorLogin": "Donor Sign In",
      "auth.donorReg": "Donor Registration",
      "auth.ngoLogin": "NGO Sign In",
      "auth.ngoReg": "NGO Registration",
      "auth.adminLogin": "Admin Sign In",
      "auth.email": "Email Address",
      "auth.password": "Password",
      "auth.signIn": "Sign In",
      "auth.createAccount": "Create Account",

      "dash.donorTitle": "Donor Dashboard",
      "dash.ngoTitle": "NGO Distribution Dashboard",
      "dash.adminTitle": "Admin Dashboard",
      "dash.totalDonations": "Total Donations",
      "dash.delivered": "Delivered",
      "dash.inProgress": "Accepted / In Progress",
      "dash.pending": "Pending",
      "dash.peopleHelped": "People Helped",
      "dash.newDonation": "+ Donate Food",
      "dash.myDonations": "My Donations",
      "dash.trackOrder": "Order Tracking",
      "dash.history": "Donation History",
      "dash.browseFood": "Available Donations",
      "dash.myRequests": "My Requests",
      "dash.users": "Users & NGOs",
      "dash.analytics": "Reports & Analytics",
      "dash.overview": "Dashboard",
      "dash.myImpact": "My Impact",
      "dash.notifications": "Notifications",
      "dash.receivedFood": "Received Food",
      "dash.postReq": "Post Food Requirements",
      "dash.rescue": "Food Rescue Monitoring",
      "dash.marketplace": "Food Marketplace",
      "dash.manageDonors": "Manage Donors",
      "dash.manageNgos": "Manage NGOs",
      "dash.manageDonations": "Manage Donations",
      "dash.manageRequests": "Manage Requests",
      "dash.manageDeliveries": "Manage Deliveries",
      "dash.settings": "Settings",
      "mkt.title": "Discounted Food Marketplace",
      "mkt.subtitle": "Safe, verified surplus food rescued before its pickup deadline at discounted community prices.",

      // Tracking Statuses
      "status.Pending": "Pending",
      "status.Accepted": "Accepted",
      "status.Ready for Pickup": "Ready for Pickup",
      "status.Collected": "Collected",
      "status.Completed": "Delivered",
      "status.Expired": "Expired",
      "status.Cancelled": "Cancelled",

      // Messages
      "msg.required": "This field is required.",
      "msg.invalidEmail": "Please enter a valid email address.",
      "msg.contactSuccess": "Thank you! Your message has been received by FoodBridge."
    },

    kn: {
      // Top & Nav
      "nav.home": "ಮುಖಪುಟ",
      "nav.about": "ನಮ್ಮ ಬಗ್ಗೆ",
      "nav.how": "ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ",
      "nav.impact": "ನಮ್ಮ ಪ್ರಭಾವ",
      "nav.contact": "ಸಂಪರ್ಕಿಸಿ",
      "nav.track": "ದಾನ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ",
      "nav.login": "ಲಾಗಿನ್",
      "nav.getStarted": "ಪ್ರಾರಂಭಿಸಿ",
      "nav.dashboard": "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
      "nav.profile": "ನನ್ನ ಪ್ರೊಫೈಲ್",
      "nav.signOut": "ಲಾಗ್ ಔಟ್",

      // Hero
      "hero.badge": "ನಿಜವಾದ ಆಹಾರ, ನಿಜವಾದ ಪ್ರಭಾವ",
      "hero.title": "ಉತ್ತಮ ಆಹಾರಕ್ಕೆ ಎರಡನೇ ಅವಕಾಶ ಬೇಕು.",
      "hero.subtitle": "ಹೆಚ್ಚುವರಿ ಆಹಾರ ಮತ್ತು ಹಸಿದವರ ನಡುವಿನ ಅಂತರವನ್ನು ಕಡಿಮೆ ಮಾಡಿ — ಯಾವುದೇ ಆಹಾರ ವ್ಯರ್ಥವಾಗಬಾರದು.",
      "hero.donateBtn": "ಆಹಾರ ದಾನ ಮಾಡಿ",
      "hero.ngoBtn": "NGO ಆಗಿ ಸೇರಿ",
      "hero.stat1": "ಹಂಚಿದ ಊಟಗಳು",
      "hero.stat2": "ನೋಂದಾಯಿತ NGOಗಳು",
      "hero.stat3": "ನಗರಗಳು",

      // Why & About
      "why.title": "ಫುಡ್‌ಬ್ರಿಡ್ಜ್ ಏಕೆ?",
      "why.subtitle": "ಆಹಾರ ವ್ಯರ್ಥವನ್ನು ಕಡಿಮೆ ಮಾಡಲು ಮತ್ತು ಆರೋಗ್ಯಕರ, ದಯಾಳು ಸಮಾಜವನ್ನು ನಿರ್ಮಿಸಲು ಸರಳ ಮತ್ತು ಶಕ್ತಿಶಾಲಿ ಮಾರ್ಗ.",
      "why.c1.title": "ಆಹಾರ ವ್ಯರ್ಥ ತಡೆಯಿರಿ",
      "why.c1.desc": "ಹೋಟೆಲ್ ಮತ್ತು ಸಮಾರಂಭಗಳಿಂದ ಉಳಿದ ಆಹಾರವನ್ನು ಹಾಳಾಗುವ ಮುನ್ನ ರಕ್ಷಿಸಿ.",
      "why.c2.title": "ಸಮುದಾಯಗಳಿಗೆ ನೆರವಾಗಿ",
      "why.c2.desc": "ಪೌಷ್ಟಿಕ ಆಹಾರವನ್ನು ನೇರವಾಗಿ ಆಶ್ರಯ ತಾಣಗಳು ಮತ್ತು ಅಗತ್ಯವಿರುವವರಿಗೆ ತಲುಪಿಸಿ.",
      "why.c3.title": "ಸುಸ್ಥಿರ ಭವಿಷ್ಯ ನಿರ್ಮಿಸಿ",
      "why.c3.desc": "ಸ್ಥಳೀಯ ಆಹಾರ ಮರುಹಂಚಿಕೆಯ ಮೂಲಕ ಪರಿಸರ ಮಾಲಿನ್ಯವನ್ನು ಕಡಿಮೆ ಮಾಡಿ.",
      "why.c4.title": "ನಿಜವಾದ ಬದಲಾವಣೆ ತನ್ನಿ",
      "why.c4.desc": "ಪ್ರತಿ ಊಟವನ್ನು ಅಡುಗೆಮನೆಯಿಂದ ವಿತರಣೆಯವರೆಗೆ ನೇರವಾಗಿ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ.",
      "activity.title": "ಇತ್ತೀಚಿನ ಚಟುವಟಿಕೆ",
      "activity.empty": "ಇನ್ನೂ ಯಾವುದೇ ಡೇಟಾಬೇಸ್ ಚಟುವಟಿಕೆ ಇಲ್ಲ. ದಾನಿಯಾಗಿ ಲಾಗಿನ್ ಆಗಿ ಮೊದಲ ಆಹಾರ ದಾನವನ್ನು ಸೇರಿಸಿ!",

      "about.eyebrow": "ಫುಡ್‌ಬ್ರಿಡ್ಜ್ ಬಗ್ಗೆ",
      "about.title": "ಸಮುದಾಯ ಆಧಾರಿತ ಆಹಾರ ರಕ್ಷಣಾ ಜಾಲ",
      "about.desc": "ಫುಡ್‌ಬ್ರಿಡ್ಜ್ ಆಹಾರ ದಾನಿಗಳು, NGOಗಳು ಮತ್ತು ಸ್ವಯಂಸೇವಕರನ್ನು ಸಂಪರ್ಕಿಸಿ ಹಸಿವನ್ನು ನೀಗಿಸುವ ವೇದಿಕೆಯಾಗಿದೆ.",
      "about.missionTitle": "ನಮ್ಮ ಧ್ಯೇಯ",
      "about.missionDesc": "ಅಗತ್ಯವಿರುವವರಿಗೆ ಉತ್ತಮ ಆಹಾರ ತಲುಪುವಂತೆ ಮಾಡಿ ಸುಸ್ಥಿರ ಭವಿಷ್ಯ ನಿರ್ಮಿಸುವುದು.",

      // How It Works
      "how.eyebrow": "ಸರಳ 3 ಹಂತಗಳು",
      "how.title": "ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ",
      "how.s1.title": "1. ಆಹಾರ ದಾನ ಮಾಡಿ",
      "how.s1.desc": "ಪ್ರಮಾಣ, ಅವಧಿ ಮತ್ತು ಪಿಕಪ್ ವಿಳಾಸದೊಂದಿಗೆ ಹೆಚ್ಚುವರಿ ಆಹಾರವನ್ನು ಸೇರಿಸಿ.",
      "how.s2.title": "2. NGOಗಳು ಸ್ವೀಕರಿಸುತ್ತವೆ",
      "how.s2.desc": "ಹತ್ತಿರದ ಪರಿಶೀಲಿತ NGOಗಳು ಆಹಾರ ಪಟ್ಟಿಯನ್ನು ನೋಡಿ ವಿನಂತಿಸುತ್ತವೆ.",
      "how.s3.title": "3. ಜನರಿಗೆ ತಲುಪುತ್ತದೆ",
      "how.s3.desc": "ಆಹಾರವನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಸಂಗ್ರಹಿಸಿ ಅಗತ್ಯವಿರುವವರಿಗೆ ವಿತರಿಸಲಾಗುತ್ತದೆ.",

      // Choose Your Portal
      "portal.title": "ನಿಮ್ಮ ಪೋರ್ಟಲ್ ಆಯ್ಕೆಮಾಡಿ",
      "portal.subtitle": "ಒಟ್ಟಾಗಿ ನಾವು ದೊಡ್ಡ ಬದಲಾವಣೆ ತರಬಹುದು. ಪ್ರಾರಂಭಿಸಲು ನಿಮ್ಮ ಪಾತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
      "portal.donor.title": "ನಾನು ದಾನಿ (Donor)",
      "portal.donor.desc": "ಹೆಚ್ಚುವರಿ ಆಹಾರವಿದೆಯೇ? ದಾನ ಮಾಡಿ ಮತ್ತು ಸಹಾಯ ಮಾಡಿ.",
      "portal.ngo.title": "ನಾನು NGO",
      "portal.ngo.desc": "ಆಹಾರ ದಾನವನ್ನು ಸ್ವೀಕರಿಸಿ ಮತ್ತು ಸಮುದಾಯಕ್ಕೆ ಹಂಚಿ.",
      "portal.admin.title": "ನಾನು ಆಡಳಿತಗಾರ (Admin)",
      "portal.admin.desc": "ಬಳಕೆದಾರರು, ದಾನಗಳು ಮತ್ತು ವೇದಿಕೆಯನ್ನು ನಿರ್ವಹಿಸಿ.",
      "portal.continue": "ಮುಂದುವರಿಯಿರಿ →",
      "portal.tagline": "ವಿಭಿನ್ನ ಪಾತ್ರಗಳು. ಒಂದೇ ಗುರಿ.",

      // Rescue System
      "rescue.title": "ಆಹಾರ ರಕ್ಷಣಾ ಎಚ್ಚರಿಕೆ ವ್ಯವಸ್ಥೆ",
      "rescue.desc": "ಯಾವುದೇ ಆಹಾರ ವ್ಯರ್ಥವಾಗುವುದಿಲ್ಲ. ಗಡುವಿನೊಳಗೆ NGO ಸ್ವೀಕರಿಸದಿದ್ದರೆ, ಹತ್ತಿರದ NGOಗಳಿಗೆ ಎಚ್ಚರಿಕೆ ಕಳುಹಿಸಲಾಗುತ್ತದೆ.",
      "rescue.st1": "1. ದಾನಿ ಆಹಾರ ಸೇರಿಸುತ್ತಾರೆ",
      "rescue.st2": "2. NGOಗಳಿಗೆ ಮಾಹಿತಿ",
      "rescue.st3": "3. ಯಾರೂ ಸ್ವೀಕರಿಸದಿದ್ದರೆ?",
      "rescue.st4": "4. ರಕ್ಷಣಾ ಆಯ್ಕೆಗಳು",
      "rescue.st5": "5. ಅವಧಿ ಮುಕ್ತಾಯ",

      // Contact & Footer
      "contact.title": "ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ",
      "contact.subtitle": "ಬೆಂಬಲ, ಸಹಭಾಗಿತ್ವ ಅಥವಾ ಯಾವುದೇ ಪ್ರಶ್ನೆಗಳಿಗೆ ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ.",
      "contact.send": "ಸಂದೇಶ ಕಳುಹಿಸಿ",
      "footer.tagline": "ಒಂದೊಂದೇ ದಾನದ ಮೂಲಕ ಹಸಿವನ್ನು ಗೆಲ್ಲೋಣ.",

      // Auth & Dashboards
      "auth.donorLogin": "ದಾನಿ ಲಾಗಿನ್",
      "auth.donorReg": "ದಾನಿ ನೋಂದಣಿ",
      "auth.ngoLogin": "NGO ಲಾಗಿನ್",
      "auth.ngoReg": "NGO ನೋಂದಣಿ",
      "auth.adminLogin": "ಆಡಳಿತಗಾರರ ಲಾಗಿನ್",
      "auth.email": "ಇಮೇಲ್ ವಿಳಾಸ",
      "auth.password": "ಪಾಸ್‌ವರ್ಡ್",
      "auth.signIn": "ಲಾಗಿನ್ ಆಗಿ",
      "auth.createAccount": "ಖಾತೆ ರಚಿಸಿ",

      "dash.donorTitle": "ದಾನಿ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
      "dash.ngoTitle": "NGO ವಿತರಣಾ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
      "dash.adminTitle": "ಆಡಳಿತಗಾರರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
      "dash.totalDonations": "ಒಟ್ಟು ದಾನಗಳು",
      "dash.delivered": "ವಿತರಿಸಲಾಗಿದೆ",
      "dash.inProgress": "ಪ್ರಗತಿಯಲ್ಲಿದೆ",
      "dash.pending": "ಬಾಕಿ ಇದೆ",
      "dash.peopleHelped": "ಸಹಾಯ ಪಡೆದ ಜನರು",
      "dash.newDonation": "+ ಆಹಾರ ದಾನ ಮಾಡಿ",
      "dash.myDonations": "ನನ್ನ ದಾನಗಳು",
      "dash.trackOrder": "ಆರ್ಡರ್ ಟ್ರ್ಯಾಕಿಂಗ್",
      "dash.history": "ದಾನ ಇತಿಹಾಸ",
      "dash.browseFood": "ಲಭ್ಯವಿರುವ ದಾನಗಳು",
      "dash.myRequests": "ನನ್ನ ವಿನಂತಿಗಳು",
      "dash.users": "ಬಳಕೆದಾರರು ಮತ್ತು NGOಗಳು",
      "dash.analytics": "ವರದಿಗಳು ಮತ್ತು ವಿಶ್ಲೇಷಣೆ",
      "dash.overview": "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
      "dash.myImpact": "ನನ್ನ ಪ್ರಭಾವ",
      "dash.notifications": "ಅಧಿಸೂಚನೆಗಳು",
      "dash.receivedFood": "ಸ್ವೀಕರಿಸಿದ ಆಹಾರ",
      "dash.postReq": "ಆಹಾರ ಬೇಡಿಕೆ ಪೋಸ್ಟ್ ಮಾಡಿ",
      "dash.rescue": "ಆಹಾರ ರಕ್ಷಣಾ ಮೇಲ್ವಿಚಾರಣೆ",
      "dash.marketplace": "ಆಹಾರ ಮಾರುಕಟ್ಟೆ",
      "dash.manageDonors": "ದಾನಿಗಳನ್ನು ನಿರ್ವಹಿಸಿ",
      "dash.manageNgos": "NGOಗಳನ್ನು ನಿರ್ವಹಿಸಿ",
      "dash.manageDonations": "ದಾನಗಳನ್ನು ನಿರ್ವಹಿಸಿ",
      "dash.manageRequests": "ವಿನಂತಿಗಳನ್ನು ನಿರ್ವಹಿಸಿ",
      "dash.manageDeliveries": "ವಿತರಣೆಗಳನ್ನು ನಿರ್ವಹಿಸಿ",
      "dash.settings": "ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
      "mkt.title": "ರಿಯಾಯಿತಿ ಆಹಾರ ಮಾರುಕಟ್ಟೆ",
      "mkt.subtitle": "ಸುರಕ್ಷಿತ ಪಿಕಪ್ ಗಡುವಿನೊಳಗೆ ರಕ್ಷಿಸಲಾದ ಹೆಚ್ಚುವರಿ ಆಹಾರವನ್ನು ರಿಯಾಯಿತಿ ದರದಲ್ಲಿ ಕಾಯ್ದಿರಿಸಿ.",

      // Tracking Statuses
      "status.Pending": "ಬಾಕಿ ಇದೆ",
      "status.Accepted": "ಸ್ವೀಕರಿಸಲಾಗಿದೆ",
      "status.Ready for Pickup": "ಪಿಕಪ್‌ಗೆ ಸಿದ್ಧ",
      "status.Collected": "ಸಂಗ್ರಹಿಸಲಾಗಿದೆ",
      "status.Completed": "ವಿತರಿಸಲಾಗಿದೆ",
      "status.Expired": "ಅವಧಿ ಮುಗಿದಿದೆ",
      "status.Cancelled": "ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ",

      // Messages
      "msg.required": "ಈ ಕ್ಷೇತ್ರ ಅಗತ್ಯವಿದೆ.",
      "msg.invalidEmail": "ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ ಇಮೇಲ್ ನಮೂದಿಸಿ.",
      "msg.contactSuccess": "ಧನ್ಯವಾದಗಳು! ನಿಮ್ಮ ಸಂದೇಶವನ್ನು ಸ್ವೀಕರಿಸಲಾಗಿದೆ."
    },

    hi: {
      // Top & Nav
      "nav.home": "होम",
      "nav.about": "हमारे बारे में",
      "nav.how": "यह कैसे काम करता है",
      "nav.impact": "हमारा प्रभाव",
      "nav.contact": "संपर्क करें",
      "nav.track": "दान ट्रैक करें",
      "nav.login": "लॉगिन",
      "nav.getStarted": "शुरू करें",
      "nav.dashboard": "डैशबोर्ड",
      "nav.profile": "मेरी प्रोफ़ाइल",
      "nav.signOut": "लॉग आउट",

      // Hero
      "hero.badge": "असली भोजन, असली प्रभाव",
      "hero.title": "अच्छे भोजन को दूसरा मौका मिलना चाहिए।",
      "hero.subtitle": "अतिरिक्त भोजन और ज़रूरतमंद लोगों के बीच की दूरी मिटाएँ — क्योंकि कोई भी भोजन बर्बाद नहीं होना चाहिए।",
      "hero.donateBtn": "भोजन दान करें",
      "hero.ngoBtn": "NGO के रूप में जुड़ें",
      "hero.stat1": "भोजन बाँटे गए",
      "hero.stat2": "पंजीकृत NGO",
      "hero.stat3": "शहर शामिल",

      // Why & About
      "why.title": "FoodBridge क्यों?",
      "why.subtitle": "भोजन की बर्बादी कम करने और एक स्वस्थ, दयालु समुदाय बनाने का सरल और प्रभावी तरीका।",
      "why.c1.title": "भोजन की बर्बादी रोकें",
      "why.c1.desc": "रेस्तरां, होटल और आयोजनों से बचे सुरक्षित भोजन को खराब होने से पहले बचाएँ।",
      "why.c2.title": "समुदायों की सहायता करें",
      "why.c2.desc": "पौष्टिक भोजन सीधे आश्रय गृहों और सामुदायिक रसोई तक पहुँचाएँ।",
      "why.c3.title": "सतत भविष्य बनाएँ",
      "why.c3.desc": "स्थानीय भोजन पुनर्वितरण के माध्यम से कचरा और प्रदूषण कम करें।",
      "why.c4.title": "वास्तविक प्रभाव डालें",
      "why.c4.desc": "रसोई से अंतिम वितरण तक हर भोजन को लाइव ट्रैक करें।",
      "activity.title": "हाल की गतिविधि",
      "activity.empty": "अभी कोई डेटाबेस गतिविधि नहीं है। पहला दान जोड़ने के लिए दाता के रूप में लॉगिन करें!",

      "about.eyebrow": "FoodBridge के बारे में",
      "about.title": "एक समुदाय-संचालित खाद्य बचाव नेटवर्क",
      "about.desc": "FoodBridge एक सामुदायिक मंच है जो भोजन की बर्बादी रोकने और भूख से लड़ने के लिए दाताओं, NGO और स्वयंसेवकों को जोड़ता है।",
      "about.missionTitle": "हमारा मिशन",
      "about.missionDesc": "यह सुनिश्चित करके एक टिकाऊ भविष्य बनाना कि अच्छा भोजन ज़रूरतमंद लोगों तक पहुँचे।",

      // How It Works
      "how.eyebrow": "सरल 3-चरण प्रक्रिया",
      "how.title": "यह कैसे काम करता है",
      "how.s1.title": "1. भोजन दान करें",
      "how.s1.desc": "मात्रा, समाप्ति समय और पिकअप पते के साथ अतिरिक्त भोजन साझा करें।",
      "how.s2.title": "2. NGO प्राप्त करते हैं",
      "how.s2.desc": "आस-पास के सत्यापित NGO लिस्टिंग देखकर पिकअप का अनुरोध करते हैं।",
      "how.s3.title": "3. लोगों तक पहुँच",
      "how.s3.desc": "भोजन सुरक्षित रूप से एकत्र कर ज़रूरतमंद लोगों तक पहुँचाया जाता है।",

      // Choose Your Portal
      "portal.title": "अपना पोर्टल चुनें",
      "portal.subtitle": "साथ मिलकर हम बड़ा बदलाव ला सकते हैं। शुरू करने के लिए अपनी भूमिका चुनें।",
      "portal.donor.title": "मैं दाता हूँ (Donor)",
      "portal.donor.desc": "अतिरिक्त भोजन है? दान करें और मदद करें।",
      "portal.ngo.title": "मैं एक NGO हूँ",
      "portal.ngo.desc": "भोजन दान प्राप्त करें और अपने समुदाय की सहायता करें।",
      "portal.admin.title": "मैं एडमिन हूँ (Admin)",
      "portal.admin.desc": "उपयोगकर्ताओं, दान और मंच की गतिविधियों का प्रबंधन करें।",
      "portal.continue": "आगे बढ़ें →",
      "portal.tagline": "अलग-अलग भूमिकाएँ। एक लक्ष्य।",

      // Rescue System
      "rescue.title": "फूड रेस्क्यू अलर्ट सिस्टम",
      "rescue.desc": "कोई भी भोजन बर्बाद नहीं होता। समय सीमा में NGO द्वारा स्वीकार न करने पर नजदीकी NGO को अलर्ट भेजा जाता है।",
      "rescue.st1": "1. दाता भोजन जोड़ता है",
      "rescue.st2": "2. NGO को सूचना",
      "rescue.st3": "3. कोई स्वीकार न करे?",
      "rescue.st4": "4. बचाव विकल्प",
      "rescue.st5": "5. समय समाप्त",

      // Contact & Footer
      "contact.title": "संपर्क करें",
      "contact.subtitle": "सहायता, साझेदारी या किसी भी प्रश्न के लिए हमसे संपर्क करें।",
      "contact.send": "संदेश भेजें",
      "footer.tagline": "एक समय में एक दान, भूख से लड़ते हुए।",

      // Auth & Dashboards
      "auth.donorLogin": "दाता लॉगिन",
      "auth.donorReg": "दाता पंजीकरण",
      "auth.ngoLogin": "NGO लॉगिन",
      "auth.ngoReg": "NGO पंजीकरण",
      "auth.adminLogin": "एडमिन लॉगिन",
      "auth.email": "ईमेल पता",
      "auth.password": "पासवर्ड",
      "auth.signIn": "साइन इन करें",
      "auth.createAccount": "खाता बनाएँ",

      "dash.donorTitle": "दाता डैशबोर्ड",
      "dash.ngoTitle": "NGO वितरण डैशबोर्ड",
      "dash.adminTitle": "एडमिन डैशबोर्ड",
      "dash.totalDonations": "कुल दान",
      "dash.delivered": "वितरित",
      "dash.inProgress": "प्रगति में",
      "dash.pending": "लंबित",
      "dash.peopleHelped": "मदद प्राप्त लोग",
      "dash.newDonation": "+ भोजन दान करें",
      "dash.myDonations": "मेरे दान",
      "dash.trackOrder": "ऑर्डर ट्रैकिंग",
      "dash.history": "दान इतिहास",
      "dash.browseFood": "उपलब्ध दान",
      "dash.myRequests": "मेरे अनुरोध",
      "dash.users": "उपयोगकर्ता और NGO",
      "dash.analytics": "रिपोर्ट और विश्लेषण",
      "dash.overview": "डैशबोर्ड",
      "dash.myImpact": "मेरा प्रभाव",
      "dash.notifications": "सूचनाएँ",
      "dash.receivedFood": "प्राप्त भोजन",
      "dash.postReq": "भोजन आवश्यकता पोस्ट करें",
      "dash.rescue": "फूड रेस्क्यू निगरानी",
      "dash.marketplace": "फूड मार्केटप्लेस",
      "dash.manageDonors": "दाता प्रबंधन",
      "dash.manageNgos": "NGO प्रबंधन",
      "dash.manageDonations": "दान प्रबंधन",
      "dash.manageRequests": "अनुरोध प्रबंधन",
      "dash.manageDeliveries": "डिलीवरी प्रबंधन",
      "dash.settings": "सेटिंग्स",
      "mkt.title": "रियायती फूड मार्केटप्लेस",
      "mkt.subtitle": "सुरक्षित पिकअप समय सीमा से पहले बचाया गया अतिरिक्त भोजन रियायती दर पर आरक्षित करें।",

      // Tracking Statuses
      "status.Pending": "लंबित",
      "status.Accepted": "स्वीकृत",
      "status.Ready for Pickup": "पिकअप के लिए तैयार",
      "status.Collected": "एकत्रित",
      "status.Completed": "वितरित",
      "status.Expired": "समाप्त",
      "status.Cancelled": "रद्द",

      // Messages
      "msg.required": "यह फ़ील्ड आवश्यक है।",
      "msg.invalidEmail": "कृपया एक मान्य ईमेल पता दर्ज करें।",
      "msg.contactSuccess": "धन्यवाद! आपका संदेश FoodBridge को प्राप्त हो गया है।"
    }
  };

  window.FoodBridgeI18n = {
    getLang() {
      const saved = localStorage.getItem(LANG_KEY);
      return TRANSLATIONS[saved] ? saved : "en";
    },

    t(key, fallback) {
      const lang = this.getLang();
      return (TRANSLATIONS[lang] && TRANSLATIONS[lang][key]) || TRANSLATIONS.en[key] || fallback || key;
    },

    setLang(lang) {
      if (!TRANSLATIONS[lang]) return;
      localStorage.setItem(LANG_KEY, lang);
      document.documentElement.lang = lang;
      this.applyTranslations();
      document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-lang-btn") === lang);
      });
      window.dispatchEvent(new CustomEvent("foodbridge:langchange", { detail: { lang } }));
    },

    applyTranslations() {
      const lang = this.getLang();
      document.documentElement.lang = lang;

      document.querySelectorAll("[data-i18n]").forEach((el) => {
        const key = el.getAttribute("data-i18n");
        const txt = this.t(key);
        if (txt) el.textContent = txt;
      });

      document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
        const key = el.getAttribute("data-i18n-placeholder");
        const txt = this.t(key);
        if (txt) el.setAttribute("placeholder", txt);
      });
    },

    initSelector() {
      const current = this.getLang();
      document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
        const l = btn.getAttribute("data-lang-btn");
        btn.classList.toggle("active", l === current);
        btn.addEventListener("click", () => this.setLang(l));
      });
      this.applyTranslations();
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    window.FoodBridgeI18n.initSelector();
  });
})();
