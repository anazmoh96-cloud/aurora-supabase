export const STUDY_TOPICS = {
  Obstetrics: [
    "Antenatal Care",
    "Antenatal Screening",
    "Infections In Pregnancy",
    "Labour And Birth",
    "Maternal Medical Conditions In Pregnancy",
    "Fetal Medical Conditions In Pregnancy",
    "Multiple Pregnancy",
    "Complicated Pregnancy",
    "Pre-existing Medical Condition And Pregnancy",
    "Preterm Birth",
    "Post Partum",
  ],
  Gynaecology: [
    "Menstrual Disorders",
    "Contraception",
    "Early Pregnancy",
    "General Gyne Conditions",
    "Abortion",
    "Ovarian Disorders",
    "Uterine Disorders",
    "Pelvic Floor Disorders",
    "Urogynaecology",
    "Valvar And Vaginal Disorders",
    "Menopause",
    "Infertility",
    "Gynaecological Oncology",
  ],
  Basics: [
    "Physiology",
    "Endocrinology",
    "Biochemistry",
    "Anatomy",
    "Embryology",
    "Genetics",
    "Pharmacology",
    "Immunology",
    "Microbiology",
    "Pathology",
  ],
};

export const formatTopicSlug = (topic: string) => {
  return topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
};
