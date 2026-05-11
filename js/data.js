// Comprehensive Dummy Data for HealNet Platform

const hospitals = [
    {
        id: 1,
        name: "City General Hospital",
        type: "Public",
        image: "https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&q=80&w=800",
        address: "123 Main St, Metro City, ST 12345",
        distance: "2.5 km",
        rating: 4.5,
        status: "Open 24/7",
        emergencyContact: "+1 (555) 010-1234",
        facilities: ["24x7 Emergency", "ICU Available", "Pharmacy", "Laboratory", "Blood Bank", "Diagnostic Services", "Ambulance Contact Support", "Mediclaim / Insurance Accepted"],
        beds: {
            total: 500,
            available: 120,
            icuAvailable: 15,
            generalAvailable: 80,
            emergencyAvailable: 15,
            oxygenSupport: 10
        },
        insurance: ["MediAssist", "Star Health", "HDFC ERGO", "Reliance General", "Care Health"],
        about: "City General Hospital is a premier public healthcare institution offering comprehensive medical services to the community with state-of-the-art facilities."
    },
    {
        id: 2,
        name: "Sunrise Private Care",
        type: "Private",
        image: "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=800",
        address: "45 West Avenue, Metro City, ST 12346",
        distance: "5.1 km",
        rating: 4.8,
        status: "Open 24/7",
        emergencyContact: "+1 (555) 020-5678",
        facilities: ["24x7 Emergency", "ICU Available", "Maternity", "Pharmacy", "Laboratory", "Cafeteria", "Diagnostic Services", "Mediclaim / Insurance Accepted"],
        beds: {
            total: 300,
            available: 45,
            icuAvailable: 5,
            generalAvailable: 30,
            emergencyAvailable: 5,
            oxygenSupport: 5
        },
        insurance: ["Star Health", "HDFC ERGO", "Apollo Munich", "Max Bupa"],
        about: "Sunrise Private Care offers premium healthcare services with personalized attention, advanced diagnostics, and world-class specialists."
    },
    {
        id: 3,
        name: "Metro Central Clinic",
        type: "Public",
        image: "https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&q=80&w=800",
        address: "88 Central Square, Metro City, ST 12347",
        distance: "1.2 km",
        rating: 4.2,
        status: "Open 8AM - 10PM",
        emergencyContact: "+1 (555) 030-9012",
        facilities: ["OPD", "Pharmacy", "Laboratory", "Diagnostic Services"],
        beds: {
            total: 50,
            available: 10,
            icuAvailable: 0,
            generalAvailable: 10,
            emergencyAvailable: 0,
            oxygenSupport: 0
        },
        insurance: ["MediAssist", "Star Health"],
        about: "A localized clinic providing essential day-to-day healthcare, OPD consultations, and basic diagnostics."
    },
    {
        id: 4,
        name: "Hope specialized Heart Institute",
        type: "Private",
        image: "https://images.unsplash.com/photo-1632833239869-a37e3a5806d2?auto=format&fit=crop&q=80&w=800",
        address: "212 Cardiac Way, Metro City, ST 12348",
        distance: "8.4 km",
        rating: 4.9,
        status: "Open 24/7",
        emergencyContact: "+1 (555) 040-3456",
        facilities: ["24x7 Emergency", "ICU Available", "Pharmacy", "Blood Bank", "Diagnostic Services", "Ambulance Contact Support", "Mediclaim / Insurance Accepted"],
        beds: {
            total: 200,
            available: 30,
            icuAvailable: 10,
            generalAvailable: 15,
            emergencyAvailable: 5,
            oxygenSupport: 30
        },
        insurance: ["All Major Insurances"],
        about: "A dedicated institute for advanced cardiac care, featuring top-tier cardiologists and specialized cardiac ICUs."
    }
];

const doctors = [
    {
        id: 1,
        name: "Dr. Rajesh Sharma",
        specialty: "Interventional Cardiologist",
        department: "Cardiology",
        hospitalId: 1,
        hospitalName: "City General Hospital",
        experience: "15 Years",
        image: "images/doc_male_1.png",
        available: true,
        timing: "Mon-Fri, 9:00 AM - 2:00 PM",
        symptoms: ["Chest Pain", "High Blood Pressure", "Palpitations", "Shortness of Breath", "Heart Attack", "Dizziness", "Cardiac Arrest"]
    },
    {
        id: 2,
        name: "Dr. Priya Desai",
        specialty: "Pediatric Cardiologist",
        department: "Cardiology",
        hospitalId: 2,
        hospitalName: "Sunrise Private Care",
        experience: "10 Years",
        image: "images/doc_female_1.png",
        available: false,
        timing: "Tue-Sat, 10:00 AM - 4:00 PM",
        symptoms: ["Congenital Heart Defect", "Irregular Heartbeat", "Fainting", "Cyanosis", "Heart Murmur"]
    },
    {
        id: 3,
        name: "Dr. Vikram Singh",
        specialty: "Neurologist",
        department: "Neurology",
        hospitalId: 4,
        hospitalName: "Hope specialized Heart Institute",
        experience: "18 Years",
        image: "images/doc_senior.png",
        available: true,
        timing: "Mon-Wed, 10:00 AM - 5:00 PM",
        symptoms: ["Headache", "Dizziness", "Numbness", "Seizures", "Memory Loss", "Migraine", "Stroke", "Tremors"]
    },
    {
        id: 4,
        name: "Dr. Neha Kapoor",
        specialty: "Pediatrician",
        department: "Pediatrics",
        hospitalId: 1,
        hospitalName: "City General Hospital",
        experience: "8 Years",
        image: "images/doc_female_1.png",
        available: true,
        timing: "Mon-Sat, 8:00 AM - 2:00 PM",
        symptoms: ["Fever", "Cough", "Childhood Vaccination", "Stomach Ache", "Vomiting", "Rash", "Common Cold"]
    },
    {
        id: 5,
        name: "Dr. Sanjay Gupta",
        specialty: "Orthopedic Surgeon",
        department: "Orthopedics",
        hospitalId: 2,
        hospitalName: "Sunrise Private Care",
        experience: "22 Years",
        image: "images/doc_senior.png",
        available: true,
        timing: "Mon-Thu, 2:00 PM - 7:00 PM",
        symptoms: ["Joint Pain", "Fracture", "Back Pain", "Arthritis", "Sports Injury", "Sprain", "Muscle Tear"]
    },
    {
        id: 6,
        name: "Dr. Ramesh Patel",
        specialty: "General Physician",
        department: "General Medicine",
        hospitalId: 3,
        hospitalName: "Metro Central Clinic",
        experience: "12 Years",
        image: "images/doc_male_1.png",
        available: true,
        timing: "Daily, 10:00 AM - 6:00 PM",
        symptoms: ["Fever", "Cold", "Flu", "Fatigue", "Body Ache", "Viral Infection", "Diabetes", "Hypertension", "Indigestion"]
    },
    {
        id: 7,
        name: "Dr. Anjali Verma",
        specialty: "Dermatologist",
        department: "Dermatology",
        hospitalId: 2,
        hospitalName: "Sunrise Private Care",
        experience: "9 Years",
        image: "images/doc_female_1.png",
        available: true,
        timing: "Mon, Wed, Fri, 11:00 AM - 3:00 PM",
        symptoms: ["Skin Rash", "Acne", "Hair Fall", "Itching", "Eczema", "Psoriasis", "Fungal Infection"]
    },
    {
        id: 8,
        name: "Dr. Meera Iyer",
        specialty: "Gynaecologist",
        department: "Gynaecology",
        hospitalId: 1,
        hospitalName: "City General Hospital",
        experience: "14 Years",
        image: "images/doc_female_1.png",
        available: true,
        timing: "Tue-Sat, 9:00 AM - 1:00 PM",
        symptoms: ["Pregnancy", "PCOS", "Irregular Periods", "Pelvic Pain", "Infertility", "Menopause"]
    },
    {
        id: 9,
        name: "Dr. Amit Banerjee",
        specialty: "Oncologist",
        department: "Oncology",
        hospitalId: 4,
        hospitalName: "Hope specialized Heart Institute",
        experience: "20 Years",
        experience: "20 Years",
        image: "images/doc_senior.png",
        available: true,
        timing: "Mon-Fri, 10:00 AM - 4:00 PM",
        symptoms: ["Tumor", "Cancer Consult", "Chemotherapy Follow-up", "Unexplained Weight Loss", "Lump", "Biopsy"]
    }
];

const departments = [
    "Cardiology",
    "Neurology",
    "Pediatrics",
    "Orthopedics",
    "General Medicine",
    "Dermatology",
    "Gynaecology",
    "Oncology"
];

const services = [
    {
        id: "tracking",
        title: "Hospital Tracking",
        description: "Find and track nearby hospitals, view live bed availability and facilities.",
        icon: "bi-geo-alt-fill",
        color: "primary",
        link: "tracking.html"
    },
    {
        id: "doctors",
        title: "Find Doctors",
        description: "Search specialists by department, symptoms, or hospital.",
        icon: "bi-people-fill",
        color: "info",
        link: "doctors.html"
    },
    {
        id: "emergency",
        title: "Emergency Assist",
        description: "Quick access to ambulance contacts, blood banks, and 24/7 care.",
        icon: "bi-heart-pulse-fill",
        color: "danger",
        link: "emergency.html"
    },
    {
        id: "facilities",
        title: "Healthcare Facilities",
        description: "Explore hospital facilities including ICU, pharmacy, and labs.",
        icon: "bi-clipboard2-pulse-fill",
        color: "success",
        link: "tracking.html"
    }
];

// Helper to make data available globally in the browser
window.HealNetData = {
    hospitals,
    doctors,
    departments,
    services
};
