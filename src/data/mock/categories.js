export const categories = [
  {
    id: 'men',
    slug: 'men',
    nameEn: 'Men',
    nameAr: 'رجال',
    taglineEn: 'Refined essentials for every day',
    taglineAr: 'أساسيات راقية لكل يوم',
    descriptionEn:
      'Clean lines, natural textures and relaxed tailoring built around the rhythms of modern life.',
    descriptionAr:
      'خطوط نظيفة ومواد طبيعية وخياطة مريحة مصممة حول إيقاع الحياة العصرية.',
    image: '/images/category-men.jpg',
    featured: true,
    order: 1,
  },
  {
    id: 'accessories',
    slug: 'accessories',
    nameEn: 'Accessories',
    nameAr: 'إكسسوارات',
    taglineEn: 'The finishing details',
    taglineAr: 'التفاصيل الختامية',
    descriptionEn:
      'Sculptural leather, fine jewellery and quiet accents that complete the story.',
    descriptionAr:
      'جلود منحوتة ومجوهرات فاخرة ولمسات هادئة تكمل إطلالتك.',
    image: '/images/category-accessories.jpg',
    featured: true,
    order: 2,
  },
  {
    id: 'footwear',
    slug: 'footwear',
    nameEn: 'Footwear',
    nameAr: 'أحذية',
    taglineEn: 'Grounded in craftsmanship',
    taglineAr: 'بأساس من الحرفية',
    descriptionEn:
      'Contemporary shapes, considered comfort and enduring materials for every step.',
    descriptionAr:
      'تصاميم عصرية وراحة مدروسة ومواد تدوم مع كل خطوة.',
    image: '/images/category-footwear.jpg',
    featured: true,
    order: 3,
  },
]

export const getCategoryById = (id) => categories.find((category) => category.id === id)