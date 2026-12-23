import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Truck,
  RotateCcw,
  CheckCircle,
  MessageCircle,
  ChevronDown,
  Sparkles,
  Heart,
  Star,
  ShoppingBag,
  ArrowRight,
  AlertCircle,
  Clock,
  Ruler,
} from 'lucide-react';
import { Product, ProductOffer, CustomerOrder } from '../types';
import { MOROCCAN_CITIES, IMAGES, PRODUCTS } from '../data/products';
import {
  sendOrderToGoogleSheets,
  getAppsScriptUrl,
} from '../services/googleSheetsService';
import {
  trackViewContent,
  trackInitiateCheckout,
  trackContact,
} from '../services/pixelService';

interface ProductVisualHighlight {
  image: string;
  title: string;
  description: string;
}

const getProductHighlights = (product: Product): ProductVisualHighlight[] => {
  switch (product.id) {
    case 'oryven-tote-bag':
    case 'alo-tote-bag':
      return [
        {
          image: product.gallery[0] || product.image,
          title: 'Motif Camouflage Signature & Toile Bio 480 g/m²',
          description:
            'Toile de coton biologique ultrarésistante et déperlante au motif camouflage raffiné, pensée pour accompagner avec style vos tenues du quotidien.',
        },
        {
          image: product.gallery[1] || IMAGES.toteDetail,
          title: 'Port Épaule Ergonomique & Confortable',
          description:
            'Doubles anses renforcées et largeur étudiée pour un maintien naturel à l’épaule sans glisser, même lorsque le sac est bien rempli.',
        },
        {
          image: product.gallery[2] || IMAGES.heroScene,
          title: 'Volume 28L & Intérieur Structuré',
          description:
            'Grand espace doublé et imperméabilisé avec poche intérieure zippée et compartiment dédié pour organiser facilement ordinateur, gourde et essentiels.',
        },
        {
          image: product.gallery[3] || IMAGES.lifestyle,
          title: 'Le Compagnon Idéal de Tous Vos Trajets',
          description:
            'Fond structuré qui reste bien droit sans s’affaisser, idéal en voiture, au studio de sport, au bureau ou lors de vos escapades du week-end.',
        },
      ];

    case 'oryven-yoga-headband':
    case 'alo-yoga-headband':
      return [
        {
          image: product.gallery[0] || product.image,
          title: 'Microfibre Oryven Soft & Finition Broderie',
          description:
            'Gros plan sur une maille extensible ultra-douce au toucher qui épouse le tour de tête sans aucune sensation de pression ni trace sur le front.',
        },
        {
          image: product.gallery[1] || IMAGES.yogaMatDetail,
          title: 'Maintien Anti-Glisse en Salle de Sport',
          description:
            'Micro-texture intérieure respirante qui garde vos cheveux parfaitement en place pendant vos séances de pilates, yoga ou entraînement intense.',
        },
        {
          image: product.gallery[2] || IMAGES.heroScene,
          title: 'Confort Studio & Séchage Rapide QuickDry',
          description:
            'Tissu technique absorbant qui régule immédiatement l’humidité tout en offrant une coupe élégante et minimaliste au studio.',
        },
        {
          image: product.gallery[3] || IMAGES.lifestyle,
          title: 'Style Polyvalent en Extérieur & au Quotidien',
          description:
            'Léger et respirant, il vous accompagne avec allure de vos entraînements en plein air à toutes vos sorties quotidiennes.',
        },
      ];

    case 'oryven-visor':
    case 'alo-visor':
      return [
        {
          image: product.gallery[0] || product.image,
          title: 'Protection Solaire UV Haute Performance',
          description:
            'Visière galbée avec écran antireflet offrant une ombre protectrice optimale pour le padel, la course et les activités extérieures.',
        },
        {
          image: product.gallery[1] || IMAGES.lifestyle,
          title: 'Bandeau Éponge Intérieur Absorbant',
          description:
            'Doublure frontale en molleton doux absorbant immédiatement la transpiration pour éviter qu’elle ne coule dans les yeux.',
        },
        {
          image: product.gallery[2] || IMAGES.heroScene,
          title: 'Lanière Réglable Anti-Accroche',
          description:
            'Fermeture arrière micro-velcro douce qui ne tire pas les cheveux et permet un ajustement précis et personnalisé.',
        },
        {
          image: product.gallery[3] || IMAGES.toteDetail,
          title: 'Poids Plume & Résistance Déperlante',
          description:
            'Ne pèse que 65 grammes pour un confort d’oubli total, avec tissu micro-sergé qui repousse l’humidité et les taches.',
        },
      ];

    case 'oryven-non-slip-grip-socks':
    case 'alo-non-slip-grip-socks':
      return [
        {
          image: product.gallery[0] || product.image,
          title: 'Picots Silicone Anti-Dérapants',
          description:
            'Adhérence maximale sous la voûte plantaire assurant une stabilité parfaite sur le tapis de sol ou le reformer de pilates.',
        },
        {
          image: product.gallery[1] || IMAGES.yogaMatDetail,
          title: 'Maintien de Voûte Anatomique',
          description:
            'Bande élastique de compression douce qui enveloppe le pied et empêche la chaussette de tourner ou de glisser.',
        },
        {
          image: product.gallery[2] || IMAGES.heroScene,
          title: 'Coton Peigné Doux & Respirant',
          description:
            'Tissage aéré favorisant la régulation thermique pour garder les pieds frais et confortables pendant l’effort.',
        },
        {
          image: product.gallery[3] || IMAGES.lifestyle,
          title: 'Finition Sans Couture Gênante',
          description:
            'Pointe et talon ergonomiques sans frottement pour une liberté de mouvement totale et un confort digne d’une seconde peau.',
        },
      ];

    case 'pack-complet-oryven':
      return [
        {
          image: product.image || IMAGES.studioDesktopBanner,
          title: 'La Collection Complète : 1 Sac + 1 Visière + 2 Bandeaux',
          description:
            'Tote Bag spacieux 28L en toile bio, visière athlétique UPF 50+ et 2 bandeaux absorbants ultra-doux réunis dans un seul coffret.',
        },
        {
          image: IMAGES.tote,
          title: '1x Oryven Tote Bag Toile Épaisse 480 g/m²',
          description:
            'Le cabas grande contenance avec pochettes dédiées pour votre gourde, tapis de yoga et vos indispensables quotidiens.',
        },
        {
          image: IMAGES.visor,
          title: '1x Visière Sport Athlétique UPF 50+',
          description:
            'La protection solaire athlétique avec bandeau éponge doux qui reste parfaitement en place pendant vos séances.',
        },
        {
          image: IMAGES.headband,
          title: '2x Bandeaux Yoga Headband au Choix',
          description:
            'Deux bandeaux élastiques au maintien seconde peau et séchage QuickDry aux coloris de votre choix.',
        },
      ];

    case 'oryven-hoodie-oversize':
      return [
        {
          image: product.gallery[0] || product.image,
          title: 'Coupe Oversize Structurée & Tombé Parfait',
          description:
            'Une silhouette ample contemporaine avec emmanchures tombantes pour une liberté de mouvement totale et un style minimaliste sans effort.',
        },
        {
          image: product.gallery[1] || product.image,
          title: 'Capuche Doublée Sans Cordon & Dos Structuré',
          description:
            'Capuche généreuse à double épaisseur qui garde une belle tenue même abaissée, associée à une coupe droite fluide dans le dos.',
        },
        {
          image: product.gallery[2] || IMAGES.heroScene,
          title: 'Molleton Épais 420 g/m² & Poche Kangourou',
          description:
            'Coton biologique peigné haute densité au toucher ultra-doux, doté d’une poche kangourou frontale spacieuse et de bords-côtes robustes.',
        },
        {
          image: product.gallery[3] || IMAGES.lifestyle,
          title: 'Polyvalent : Du Studio à Vos Sorties',
          description:
            'La pièce idéale à superposer avant et après vos séances de sport ou au quotidien, facile à associer à vos tenues actives comme urbaines.',
        },
      ];

    default:
      return [
        {
          image: product.gallery[0] || product.image,
          title: 'Conception & Finitions Premium',
          description:
            'Chaque détail est pensé pour allier durabilité, confort d’usage et style contemporain adapté à votre rythme actif.',
        },
        {
          image: product.gallery[1] || product.image,
          title: 'Matières Sélectionnées',
          description:
            'Tissus techniques respirants et résistants, conçus pour durer et conserver leur tenue lavage après lavage.',
        },
        {
          image: product.gallery[2] || IMAGES.heroScene,
          title: 'Ergonomie & Polyvalence',
          description:
            'Un accessoire pensé pour s’adapter aussi bien à vos entraînements quotidiens qu’à vos sorties en ville.',
        },
        {
          image: product.gallery[3] || IMAGES.lifestyle,
          title: 'Qualité Contrôlée & Confort',
          description:
            'Testé pour répondre aux exigences du mouvement libre, sans compromis sur l’élégance et la praticité.',
        },
      ];
  }
};

interface PackItemVariant {
  name: string;
  code: string;
  image: string;
}

interface PackItemVariantConfig {
  id: string;
  name: string;
  defaultImage: string;
  variants: PackItemVariant[];
  defaultVariant: string;
}

const HEADBAND_VARIANTS: PackItemVariant[] = [
  {
    name: 'Noir',
    code: '#171717',
    image: 'https://res.cloudinary.com/diptsoc4h/image/upload/v1789910363/bbyapbwquohxaokxpysv_jmqzsa.webp',
  },
  {
    name: 'Lavande',
    code: '#C8C2E6',
    image: 'https://res.cloudinary.com/diptsoc4h/image/upload/v1789910363/etndrdmao8yzwvzbwcch_dda6mr.webp',
  },
  {
    name: 'Bleu',
    code: '#97C4E8',
    image: 'https://res.cloudinary.com/diptsoc4h/image/upload/v1789910363/jwmbcpxtiqanr9uiklxa_ssrh4p.webp',
  },
  {
    name: 'Corail',
    code: '#F26D5B',
    image: 'https://res.cloudinary.com/diptsoc4h/image/upload/v1789910363/cdbz8bgrcxdvje6kyeay_gyeifc.webp',
  },
  {
    name: 'Vert',
    code: '#2E543D',
    image: 'https://res.cloudinary.com/diptsoc4h/image/upload/v1789910363/auitayygzmelcd9fdjbl_emckuz.webp',
  },
  {
    name: 'Beige',
    code: '#DACFB9',
    image: 'https://res.cloudinary.com/diptsoc4h/image/upload/v1789910363/lzwshgcbf1e7ntlzynue_ghlm7z.webp',
  },
  {
    name: 'Bordeaux',
    code: '#7A283B',
    image: 'https://res.cloudinary.com/diptsoc4h/image/upload/v1798050459/Bandeau_bordeaux_sur_gazon_de_padel_fqxqut.webp',
  },
  {
    name: 'Bleu Roi',
    code: '#1E40AF',
    image: 'https://res.cloudinary.com/diptsoc4h/image/upload/v1798050483/Bandeau_bleu_royal_sur_tapis_de_padel_pnifhg.webp',
  },
];

const PACK_COMPLET_ITEMS: PackItemVariantConfig[] = [
  {
    id: 'tote',
    name: '1x Sac Tote Bag Grand Format 28L',
    defaultImage:
      'https://res.cloudinary.com/diptsoc4h/image/upload/v1789911773/ChatGPT_Image_20_sept._2026_14_42_24_mlkskn.webp',
    variants: [
      {
        name: 'Toile Écru Naturelle',
        code: '#DACFB9',
        image:
          'https://res.cloudinary.com/diptsoc4h/image/upload/v1789911773/ChatGPT_Image_20_sept._2026_14_42_24_mlkskn.webp',
      },
    ],
    defaultVariant: 'Toile Écru Naturelle',
  },
  {
    id: 'visor',
    name: '1x Visière Sport UPF 50+',
    defaultImage:
      'https://res.cloudinary.com/diptsoc4h/image/upload/v1789911355/ChatGPT_Image_20_sept._2026_14_32_20_5_ldvl8u.webp',
    variants: [
      {
        name: 'Noir',
        code: '#171717',
        image:
          'https://res.cloudinary.com/diptsoc4h/image/upload/v1789911355/ChatGPT_Image_20_sept._2026_14_32_20_5_ldvl8u.webp',
      },
      {
        name: 'Bleu',
        code: '#8FA9BA',
        image:
          'https://res.cloudinary.com/diptsoc4h/image/upload/v1789911355/ChatGPT_Image_20_sept._2026_14_32_18_1_zttxjl.webp',
      },
      {
        name: 'Rose',
        code: '#B8395B',
        image:
          'https://res.cloudinary.com/diptsoc4h/image/upload/v1789911355/ChatGPT_Image_20_sept._2026_14_32_19_2_s702mz.webp',
      },
      {
        name: 'Mauve',
        code: '#A88B96',
        image:
          'https://res.cloudinary.com/diptsoc4h/image/upload/v1789911354/ChatGPT_Image_20_sept._2026_14_32_19_3_afxtpd.webp',
      },
      {
        name: 'Blanc',
        code: '#F5F3ED',
        image:
          'https://res.cloudinary.com/diptsoc4h/image/upload/v1789911355/ChatGPT_Image_20_sept._2026_14_32_19_4_qh8xk2.webp',
      },
    ],
    defaultVariant: 'Noir',
  },
  {
    id: 'headband1',
    name: '1er Bandeau Yoga Headband',
    defaultImage: 'https://res.cloudinary.com/diptsoc4h/image/upload/v1789910363/bbyapbwquohxaokxpysv_jmqzsa.webp',
    variants: HEADBAND_VARIANTS,
    defaultVariant: 'Noir',
  },
  {
    id: 'headband2',
    name: '2ème Bandeau Yoga Headband',
    defaultImage: 'https://res.cloudinary.com/diptsoc4h/image/upload/v1789910363/jwmbcpxtiqanr9uiklxa_ssrh4p.webp',
    variants: HEADBAND_VARIANTS,
    defaultVariant: 'Bleu',
  },
];

const PACK_TOTE_BANDEAUX_ITEMS: PackItemVariantConfig[] = [
  {
    id: 'tote',
    name: '1x Sac Tote Bag Camouflage 28L',
    defaultImage:
      'https://res.cloudinary.com/diptsoc4h/image/upload/v1794743656/Tote_bag_Oryven_%C3%A0_motif_camouflage_pos%C3%A9_sur_un_parquet_%C3%A0_c%C3%B4t%C3%A9_de_mocassins_z1x97d.webp',
    variants: [
      {
        name: 'Camouflage Signature',
        code: '#5C5B47',
        image:
          'https://res.cloudinary.com/diptsoc4h/image/upload/v1794743656/Tote_bag_Oryven_%C3%A0_motif_camouflage_pos%C3%A9_sur_un_parquet_%C3%A0_c%C3%B4t%C3%A9_de_mocassins_z1x97d.webp',
      },
    ],
    defaultVariant: 'Camouflage Signature',
  },
  {
    id: 'headband1',
    name: '1er Bandeau Yoga Headband',
    defaultImage: 'https://res.cloudinary.com/diptsoc4h/image/upload/v1798050459/Bandeau_bordeaux_sur_gazon_de_padel_fqxqut.webp',
    variants: HEADBAND_VARIANTS,
    defaultVariant: 'Bordeaux',
  },
  {
    id: 'headband2',
    name: '2ème Bandeau Yoga Headband',
    defaultImage: 'https://res.cloudinary.com/diptsoc4h/image/upload/v1798050483/Bandeau_bleu_royal_sur_tapis_de_padel_pnifhg.webp',
    variants: HEADBAND_VARIANTS,
    defaultVariant: 'Bleu Roi',
  },
];

interface ProductPageProps {
  product: Product;
  onBack: () => void;
  onOrderSuccess: (order: CustomerOrder) => void;
  onAddToCart: (product: Product, offer: ProductOffer, selectedColors: string[]) => void;
  onSelectProduct?: (product: Product) => void;
  onToggleWishlist?: (product: Product) => void;
  wishlistIds?: string[];
  onOpenGoogleSheets?: () => void;
}

export const ProductPage: React.FC<ProductPageProps> = ({
  product,
  onBack,
  onOrderSuccess,
  onAddToCart,
  onSelectProduct,
  onToggleWishlist,
  wishlistIds = [],
  onOpenGoogleSheets,
}) => {
  const isPackComplet = product.id === 'pack-complet-oryven' || product.slug === 'pack-complet-oryven';
  const isPackToteBandeaux =
    product.id === 'pack-tote-bandeaux-oryven' || product.slug === 'pack-tote-bandeaux-oryven';
  const isCustomPack = isPackComplet || isPackToteBandeaux;
  const activePackItems = isPackToteBandeaux ? PACK_TOTE_BANDEAUX_ITEMS : PACK_COMPLET_ITEMS;

  // Gallery state
  const [activeImage, setActiveImage] = useState(product.gallery[0] || product.image);

  // Check if product has multiple color variants or size variants
  const hasVariants = Boolean(product.colors && product.colors.length > 1);
  const hasSizes = Boolean(product.sizes && product.sizes.length > 0);

  // Pack item variant custom selections (supports both pack-complet-oryven and pack-tote-bandeaux-oryven)
  const [packCustomSelections, setPackCustomSelections] = useState<{
    [packIndex: number]: { [itemId: string]: string };
  }>(
    isPackToteBandeaux
      ? {
          0: {
            tote: 'Camouflage Signature',
            headband1: 'Bordeaux',
            headband2: 'Bleu Roi',
          },
          1: {
            tote: 'Camouflage Signature',
            headband1: 'Noir',
            headband2: 'Beige',
          },
        }
      : {
          0: {
            tote: 'Toile Écru Naturelle',
            visor: 'Noir',
            headband1: 'Lavande',
            headband2: 'Bleu',
          },
          1: {
            tote: 'Toile Écru Naturelle',
            visor: 'Rose',
            headband1: 'Noir',
            headband2: 'Corail',
          },
        }
  );
  const [activePackIndex, setActivePackIndex] = useState(0);

  const handlePackItemSelect = (packIndex: number, itemId: string, variantName: string) => {
    setPackCustomSelections((prev) => ({
      ...prev,
      [packIndex]: {
        ...(prev[packIndex] || {}),
        [itemId]: variantName,
      },
    }));

    // Update active gallery image with the selected variant's photo for extra visibility
    const itemConfig = activePackItems.find((it) => it.id === itemId);
    const variantObj = itemConfig?.variants.find((v) => v.name === variantName);
    if (variantObj?.image) {
      setActiveImage(variantObj.image);
    }
  };

  const getPackCompletColorsList = () => {
    const list: string[] = [];
    const qty = currentOffer.quantity || 1;
    for (let i = 0; i < qty; i++) {
      const p = packCustomSelections[i] || packCustomSelections[0];
      const prefix = qty > 1 ? `[Coffret ${i + 1}] ` : '';
      if (isPackToteBandeaux) {
        list.push(
          `${prefix}Sac : ${p?.tote || 'Camouflage Signature'}`,
          `${prefix}1er Bandeau : ${p?.headband1 || 'Bordeaux'}`,
          `${prefix}2ème Bandeau : ${p?.headband2 || 'Bleu Roi'}`
        );
      } else {
        list.push(
          `${prefix}Sac : Toile Écru Naturelle`,
          `${prefix}Visière : ${p?.visor || 'Noir'}`,
          `${prefix}1er Bandeau : ${p?.headband1 || 'Lavande'}`,
          `${prefix}2ème Bandeau : ${p?.headband2 || 'Bleu'}`
        );
      }
    }
    return list;
  };

  // Sync state when product changes
  useEffect(() => {
    const defaultColorName = product.colors?.[0]?.name || '';
    const defaultColorImage = product.colors?.[0]?.image;
    const defaultSizeName = product.sizes?.[0] || '';
    setActiveImage(product.gallery[0] || defaultColorImage || product.image);
    setSelectedOfferId('x1');
    setSelectedColor(defaultColorName);
    setSelectedSize(defaultSizeName);
    setPackColors({
      0: defaultColorName,
      1: product.colors?.[1]?.name || defaultColorName,
      2: product.colors?.[2]?.name || defaultColorName,
    });
    setPackSizes({
      0: defaultSizeName,
      1: product.sizes?.[1] || defaultSizeName,
      2: product.sizes?.[2] || defaultSizeName,
    });
    if (product.id === 'pack-tote-bandeaux-oryven' || product.slug === 'pack-tote-bandeaux-oryven') {
      setPackCustomSelections({
        0: {
          tote: 'Camouflage Signature',
          headband1: 'Bordeaux',
          headband2: 'Bleu Roi',
        },
        1: {
          tote: 'Camouflage Signature',
          headband1: 'Noir',
          headband2: 'Beige',
        },
      });
    } else if (product.id === 'pack-complet-oryven' || product.slug === 'pack-complet-oryven') {
      setPackCustomSelections({
        0: {
          tote: 'Toile Écru Naturelle',
          visor: 'Noir',
          headband1: 'Lavande',
          headband2: 'Bleu',
        },
        1: {
          tote: 'Toile Écru Naturelle',
          visor: 'Rose',
          headband1: 'Noir',
          headband2: 'Corail',
        },
      });
    }
    setActivePackIndex(0);
    trackViewContent(product);
  }, [product.id, product.image]);

  // Active color for x1
  const [selectedColor, setSelectedColor] = useState(product.colors?.[0]?.name || '');
  // Active size for x1
  const [selectedSize, setSelectedSize] = useState(product.sizes?.[0] || '');

  // Multi-pack color choices (for x2 and x3)
  const [packColors, setPackColors] = useState<{ [index: number]: string }>({
    0: product.colors?.[0]?.name || '',
    1: product.colors?.[1]?.name || product.colors?.[0]?.name || '',
    2: product.colors?.[2]?.name || product.colors?.[0]?.name || '',
  });

  // Multi-pack size choices (for x2 and x3)
  const [packSizes, setPackSizes] = useState<{ [index: number]: string }>({
    0: product.sizes?.[0] || '',
    1: product.sizes?.[1] || product.sizes?.[0] || '',
    2: product.sizes?.[2] || product.sizes?.[0] || '',
  });

  // Selected Offer: default to x1 as requested
  const [selectedOfferId, setSelectedOfferId] = useState<'x1' | 'x2' | 'x3'>('x1');

  // Accordion state
  const [openTab, setOpenTab] = useState<'description' | 'features' | 'care' | 'reviews'>('description');

  // Customer Form State
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Active Offer Object
  const currentOffer = product.offers.find((o) => o.id === selectedOfferId) || product.offers[0];

  // 4 Visual highlights with descriptions for this product
  const productHighlights = getProductHighlights(product);

  const handleOfferChange = (offerId: 'x1' | 'x2' | 'x3') => {
    setSelectedOfferId(offerId);
  };

  const handleSingleColorSelect = (colorName: string) => {
    setSelectedColor(colorName);
    setPackColors((prev) => ({ ...prev, 0: colorName }));
    const matched = product.colors?.find((c) => c.name === colorName);
    if (matched?.image) {
      setActiveImage(matched.image);
    }
  };

  const handlePackColorChange = (index: number, colorName: string) => {
    setPackColors((prev) => ({ ...prev, [index]: colorName }));
    if (index === 0) {
      setSelectedColor(colorName);
    }
    const matched = product.colors?.find((c) => c.name === colorName);
    if (matched?.image) {
      setActiveImage(matched.image);
    }
  };

  // Form Validation & Submit
  const validateForm = () => {
    const errors: { [key: string]: string } = {};
    if (!fullName.trim()) errors.fullName = 'Veuillez saisir votre nom complet';
    if (!phone.trim()) {
      errors.phone = 'Veuillez saisir votre numéro de téléphone';
    } else {
      const cleanPhone = phone.replace(/[\s\-\.]/g, '');
      if (cleanPhone.length < 9) {
        errors.phone = 'Numéro de téléphone invalide (ex: 06 12 34 56 78)';
      }
    }
    if (!city.trim()) errors.city = 'Veuillez indiquer votre ville de livraison';
    if (!address.trim()) errors.address = 'Veuillez indiquer votre adresse de livraison';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);

    const chosenVariants = isCustomPack
      ? getPackCompletColorsList()
      : hasVariants && product.colors && product.colors.length > 0
        ? currentOffer.quantity === 1
          ? [hasSizes ? `${selectedColor} • Taille ${selectedSize}` : selectedColor]
          : Array.from({ length: currentOffer.quantity }).map((_, idx) => {
              const col = packColors[idx] || product.colors?.[0]?.name || '';
              if (!hasSizes) return col;
              const sz = packSizes[idx] || product.sizes?.[0] || '';
              return `${col} (Taille ${sz})`;
            })
        : hasSizes && product.sizes && product.sizes.length > 0
          ? currentOffer.quantity === 1
            ? [`Taille ${selectedSize || product.sizes[0]}`]
            : Array.from({ length: currentOffer.quantity }).map(
                (_, idx) => `Pièce ${idx + 1} : Taille ${packSizes[idx] || product.sizes?.[0] || ''}`
              )
          : [];

    // Trigger Meta Pixel InitiateCheckout event
    trackInitiateCheckout(
      [
        {
          product,
          offer: currentOffer,
          quantity: 1,
          customColors: chosenVariants,
        },
      ],
      currentOffer.totalPrice
    );

    const newOrder: CustomerOrder = {
      orderId: `ORYVEN-MA-${Math.floor(100000 + Math.random() * 900000)}`,
      createdAt: new Date().toISOString(),
      fullName: fullName.trim(),
      phone: phone.trim(),
      city: city.trim(),
      address: address.trim(),
      notes: notes.trim(),
      items: [
        {
          product,
          selectedColor:
            product.colors && product.colors.length > 0
              ? product.colors.find((c) => c.name === selectedColor) || product.colors[0]
              : undefined,
          offer: currentOffer,
          customColors: chosenVariants.length > 0 ? chosenVariants : undefined,
          quantity: 1,
        },
      ],
      totalAmount: currentOffer.totalPrice,
      status: 'confirmed',
      paymentMethod: 'cash_on_delivery',
    };

    // Send order data to Google Sheets App Script (asynchronously)
    try {
      await sendOrderToGoogleSheets(newOrder);
    } catch (err) {
      console.warn('Google Sheets Webhook notification:', err);
    }

    setIsSubmitting(false);
    onOrderSuccess(newOrder);
  };

  // Direct WhatsApp Order
  const handleWhatsAppOrder = () => {
    const targetCity = city.trim() || 'Maroc';
    const colorsText = isCustomPack
      ? getPackCompletColorsList().join('\n  • ')
      : hasVariants && product.colors && product.colors.length > 0
        ? currentOffer.quantity === 1
          ? selectedColor
          : Array.from({ length: currentOffer.quantity })
              .map((_, i) => `Pièce ${i + 1}: ${packColors[i] || selectedColor}`)
              .join(', ')
        : '';

    const colorLine = colorsText
      ? isCustomPack
        ? `🎨 Variantes du Pack :\n  • ${colorsText}\n`
        : `🎨 Couleur(s) : ${colorsText}\n`
      : '';

    const message = encodeURIComponent(
      `Bonjour Oryven Maroc ! Je souhaite commander :\n\n` +
        `🛍️ Produit : ${product.name}\n` +
        `📦 Offre : ${currentOffer.title} (${currentOffer.quantity} pièces)\n` +
        colorLine +
        `💰 Total : ${currentOffer.totalPrice} MAD (Paiement à la livraison)\n\n` +
        `👤 Client : ${fullName || 'À préciser'}\n` +
        `📞 Tél : ${phone || 'À préciser'}\n` +
        `📍 Ville : ${targetCity}\n` +
        `🏠 Adresse : ${address || 'À préciser'}`
    );

    trackContact('whatsapp');
    window.open(`https://api.whatsapp.com/send?phone=212676809781&text=${message}`, '_blank');
  };

  return (
    <div className="bg-[#FAF8F5] min-h-screen pb-20">
      {/* Main Product Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
          {/* ================= LEFT COLUMN: IMAGES & PRODUCT INFORMATION ================= */}
          <div className="lg:col-span-6 space-y-6">
            {/* Main Image Display */}
            <div className="relative aspect-square bg-white rounded-2xl overflow-hidden border border-neutral-200/90 shadow-md flex items-center justify-center p-3">
              {/* Out of Stock Overlay Badge */}
              {!product.inStock && (
                <span className="absolute top-4 left-4 z-10 bg-neutral-900/90 backdrop-blur-xs text-white text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow-md border border-neutral-700">
                  Rupture de stock
                </span>
              )}

              {/* Main Photo */}
              <img
                src={activeImage}
                alt={product.name}
                className={`w-full h-full object-cover rounded-xl transition-all duration-300 ${!product.inStock ? 'opacity-90' : ''}`}
                referrerPolicy="no-referrer"
              />
            </div>

            {/* Thumbnail Navigation */}
            {product.gallery.length > 1 && (
              <div
                className={`grid ${
                  product.gallery.length > 4 ? 'grid-cols-6' : 'grid-cols-4'
                } gap-2 sm:gap-2.5 w-full`}
              >
                {product.gallery.map((img, idx) => {
                  const matchedColor = product.colors?.find((c) => c.image === img);
                  const isSelected = activeImage === img;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setActiveImage(img);
                        if (matchedColor) {
                          handleSingleColorSelect(matchedColor.name);
                        }
                      }}
                      className={`relative aspect-square w-full rounded-xl overflow-hidden border-2 transition-all cursor-pointer group ${
                        isSelected
                          ? 'border-[#7A283B] ring-2 ring-[#7A283B]/25 scale-102 shadow-xs'
                          : 'border-neutral-200 hover:border-neutral-300 opacity-80 hover:opacity-100 hover:scale-[1.02]'
                      }`}
                      title={matchedColor ? `Coloris ${matchedColor.name}` : `${product.name} vue ${idx + 1}`}
                    >
                      <img
                        src={img}
                        alt={matchedColor ? `${product.name} - ${matchedColor.name}` : `${product.name} vue ${idx + 1}`}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        referrerPolicy="no-referrer"
                      />
                      {matchedColor && (
                        <span
                          className="absolute bottom-1 right-1 w-2.5 h-2.5 rounded-full border border-white shadow-xs"
                          style={{ backgroundColor: matchedColor.code }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Reassurance Banner for Mobile & Desktop */}
            <div className="grid grid-cols-3 gap-3 p-4 bg-white rounded-xl border border-neutral-200 text-center">
              <div className="flex flex-col items-center space-y-1">
                <Truck size={18} className="text-[#7A283B]" />
                <span className="text-[11px] font-bold text-neutral-800">Livraison Gratuite</span>
                <span className="text-[10px] text-neutral-500">24h - 48h au Maroc</span>
              </div>
              <div className="flex flex-col items-center space-y-1 border-x border-neutral-100">
                <ShieldCheck size={18} className="text-[#7A283B]" />
                <span className="text-[11px] font-bold text-neutral-800">Paiement Réception</span>
                <span className="text-[10px] text-neutral-500">Vérifiez avant de payer</span>
              </div>
              <div className="flex flex-col items-center space-y-1">
                <RotateCcw size={18} className="text-[#7A283B]" />
                <span className="text-[11px] font-bold text-neutral-800">Échange Facile</span>
                <span className="text-[10px] text-neutral-500">14 jours garantis</span>
              </div>
            </div>

            {/* Product Details Tabs / Accordions */}
            <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden divide-y divide-neutral-100">
              {/* Tab: Description */}
              <div>
                <button
                  onClick={() => setOpenTab(openTab === 'description' ? 'description' : 'description')}
                  className="w-full py-4 px-5 flex items-center justify-between text-left font-bold text-neutral-900 text-sm hover:bg-neutral-50"
                >
                  <span className="uppercase tracking-wider text-xs">Description & Conception</span>
                  <ChevronDown
                    size={16}
                    className={`transform transition-transform ${
                      openTab === 'description' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openTab === 'description' && (
                  <div className="p-5 pt-0 text-xs sm:text-sm text-neutral-600 leading-relaxed space-y-4">
                    <p>{product.description}</p>
                    <ul className="space-y-1.5 pt-2">
                      {product.features.map((f, i) => (
                        <li key={i} className="flex items-start space-x-2">
                          <CheckCircle size={14} className="text-[#7A283B] flex-shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Tab: Composition & Care */}
              <div>
                <button
                  onClick={() => setOpenTab(openTab === 'care' ? 'description' : 'care')}
                  className="w-full py-4 px-5 flex items-center justify-between text-left font-bold text-neutral-900 text-sm hover:bg-neutral-50"
                >
                  <span className="uppercase tracking-wider text-xs">Matières & Entretien</span>
                  <ChevronDown
                    size={16}
                    className={`transform transition-transform ${openTab === 'care' ? 'rotate-180' : ''}`}
                  />
                </button>
                {openTab === 'care' && (
                  <div className="p-5 pt-0 text-xs sm:text-sm text-neutral-600 leading-relaxed space-y-2">
                    <p>
                      <strong>Composition :</strong> {product.materials}
                    </p>
                    {product.dimensions && (
                      <p>
                        <strong>Dimensions :</strong> {product.dimensions}
                      </p>
                    )}
                    <p>
                      <strong>Entretien :</strong> {product.care}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ================= RIGHT COLUMN: OFFERS & EXPRESS ORDER FORM IN 1 UNIFIED BLOCK ================= */}
          <div className="lg:col-span-6 space-y-4">
            {/* Product Title, Subtitle & Stock */}
            <div className="space-y-1.5 pb-1">
              <div className="flex items-center justify-between">
                {product.inStock ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    En stock ({product.stockCount} disponibles)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                    Rupture de stock
                  </span>
                )}
                <button
                  onClick={onBack}
                  className="text-xs text-neutral-500 hover:text-[#7A283B] transition-colors cursor-pointer"
                >
                  ← Retour au catalogue
                </button>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black font-heading uppercase text-neutral-900 tracking-tight">
                {product.name}
              </h1>
              <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                {product.subtitle}
              </p>
            </div>

            {/* ================= UNIFIED SIMPLIFIED BLOCK: OFFERS + FORM ================= */}
            <div
              id="order-unified-block"
              className="bg-white rounded-2xl border-2 border-neutral-200/90 shadow-sm p-4 sm:p-5 space-y-4"
            >
              {/* Block Header */}
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                <div className="flex items-center space-x-2">
                  <div className={`p-1.5 rounded-lg ${product.inStock ? 'bg-orange-500/10 text-orange-600' : 'bg-rose-500/10 text-rose-600'}`}>
                    <Truck size={16} />
                  </div>
                  <h3 className="text-xs sm:text-sm font-black font-heading uppercase text-neutral-900 tracking-wide">
                    {product.inStock ? 'Offres & Commande Express' : 'Disponibilité & Réassort'}
                  </h3>
                </div>
                {product.inStock ? (
                  <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-orange-800 bg-orange-50 px-2 py-0.5 rounded border border-orange-200">
                    Livraison Gratuite
                  </span>
                ) : (
                  <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-rose-800 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                    Épuisé temporairement
                  </span>
                )}
              </div>

              {!product.inStock ? (
                <div className="py-6 px-3 text-center space-y-4">
                  <div className="inline-flex p-3 rounded-full bg-rose-100 text-rose-700">
                    <AlertCircle size={28} />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-base sm:text-lg font-black font-heading uppercase text-neutral-900">
                      Rupture de stock
                    </h4>
                    <p className="text-xs sm:text-sm text-neutral-600 max-w-md mx-auto leading-relaxed">
                      Ce produit ({product.name}) est actuellement victime de son succès et en rupture temporaire de stock.
                    </p>
                  </div>

                  <div className="p-4 bg-[#FAF7F2] rounded-xl border border-neutral-200 text-left space-y-2 max-w-md mx-auto">
                    <div className="flex items-center gap-2 text-xs font-bold text-neutral-800">
                      <Clock size={15} className="text-orange-600" />
                      <span>Prochain réassort en préparation</span>
                    </div>
                    <p className="text-xs text-neutral-600 leading-relaxed">
                      Notre atelier prépare un nouvel arrivage. Cliquez sur le bouton ci-dessous pour nous envoyer un message et être alerté(e) en priorité dès la remise en stock.
                    </p>
                  </div>

                  <div className="pt-2 max-w-md mx-auto">
                    <button
                      type="button"
                      onClick={() => {
                        const msg = encodeURIComponent(
                          `Bonjour Oryven Maroc ! Je souhaite être prévenu(e) en priorité dès que le produit "${product.name}" sera à nouveau disponible en stock.`
                        );
                        window.open(`https://api.whatsapp.com/send?phone=212676809781&text=${msg}`, '_blank');
                      }}
                      className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer"
                    >
                      <MessageCircle size={18} />
                      <span>Être informé(e) du prochain réassort sur WhatsApp</span>
                    </button>
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={onBack}
                      className="text-xs text-neutral-500 hover:text-[#7A283B] font-semibold underline cursor-pointer"
                    >
                      ← Voir les autres articles de la collection
                    </button>
                  </div>
                </div>
              ) : (
                <>
              {/* 1. QUANTITY OFFERS STACKED ONE BELOW THE OTHER WITH INTEGRATED VARIANTS */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-700 flex items-center">
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-white text-[9px] font-black mr-1.5 shadow-xs">
                      1
                    </span>
                    {product.offers.length > 1
                      ? (isCustomPack
                          ? 'Choisissez votre offre :'
                          : hasVariants
                            ? 'Choisissez votre offre & couleurs :'
                            : hasSizes
                              ? 'Choisissez votre offre & taille :'
                              : 'Choisissez votre offre :')
                      : 'Offre sélectionnée :'}
                  </span>
                  {product.offers.length > 1 && (
                    <span className="text-[10px] text-neutral-400 font-medium">Cliquez pour sélectionner</span>
                  )}
                </div>

                <div className="space-y-2.5">
                  {product.offers.map((offer) => {
                    const isSelected = selectedOfferId === offer.id;
                    return (
                      <div
                        key={offer.id}
                        onClick={() => handleOfferChange(offer.id)}
                        className={`w-full rounded-xl border-2 transition-all cursor-pointer p-3 sm:p-3.5 relative overflow-hidden ${
                          isSelected
                            ? 'border-orange-500 bg-gradient-to-br from-orange-500/[0.08] via-amber-500/[0.03] to-transparent shadow-xs ring-2 ring-orange-500/25'
                            : 'border-neutral-200/90 bg-[#FCFAF8] hover:border-orange-300 hover:bg-orange-50/25'
                        }`}
                      >
                        {/* Top row: Radio, Title, Badge, and Price */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center space-x-2.5 min-w-0">
                            {/* Radio indicator */}
                            <div
                              className={`w-4 h-4 rounded-full flex items-center justify-center border transition-all shrink-0 ${
                                isSelected
                                  ? 'border-orange-500 bg-orange-500 ring-2 ring-orange-200'
                                  : 'border-neutral-300 bg-white'
                              }`}
                            >
                              {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </div>

                            {/* Title & Badge */}
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`text-xs sm:text-sm tracking-tight ${
                                  isSelected ? 'font-black text-neutral-900' : 'font-bold text-neutral-800'
                                }`}
                              >
                                {offer.title}
                              </span>

                              {offer.badge && (
                                <span className="bg-gradient-to-r from-orange-500 via-orange-600 to-amber-600 text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow-xs">
                                  {offer.badge}
                                </span>
                              )}

                              {offer.bonus && (
                                <span className="hidden sm:inline-block text-[10px] font-bold text-orange-700 bg-orange-50 px-1.5 py-0.5 rounded border border-orange-200">
                                  {offer.bonus}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Price */}
                          <div className="text-right shrink-0">
                            <div className="flex items-baseline justify-end gap-1.5">
                              <span className="text-sm sm:text-base font-black text-neutral-900">
                                {offer.totalPrice}{' '}
                                <span className={`text-[10px] sm:text-xs font-bold ${isSelected ? 'text-orange-600' : 'text-neutral-700'}`}>
                                  MAD
                                </span>
                              </span>
                              {offer.originalPrice && (
                                <span className="text-[10px] sm:text-xs text-neutral-400 line-through">
                                  {offer.originalPrice} MAD
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Integrated Variant Choice when selected (side-by-side color swatches & names) */}
                        {isSelected && !isCustomPack && hasVariants && product.colors && product.colors.length > 1 && (
                          <div
                            className="mt-3 pt-2.5 border-t border-orange-200/60 space-y-2 animate-fadeIn"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {offer.quantity === 1 ? (
                              <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-[11px] font-bold text-neutral-700 uppercase tracking-wide flex items-center gap-1.5">
                                    <span>Couleur au choix :</span>
                                    <span className="text-orange-600 font-extrabold normal-case text-xs">
                                      {selectedColor || product.colors[0]?.name}
                                    </span>
                                  </span>
                                  <span className="text-[10px] text-neutral-400 font-medium">
                                    {product.colors.length} coloris
                                  </span>
                                </div>

                                {(() => {
                                  const activeColorObj =
                                    product.colors.find(
                                      (c) => c.name === (selectedColor || product.colors?.[0]?.name)
                                    ) || product.colors[0];

                                  return (
                                    <div className="flex items-center gap-3 pt-1">
                                      {/* Image à gauche qui change en fonction de la couleur choisie, sans texte */}
                                      {activeColorObj?.image && (
                                        <img
                                          src={activeColorObj.image}
                                          alt={activeColorObj.name}
                                          className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover border border-neutral-200 shadow-xs shrink-0 bg-white"
                                        />
                                      )}

                                      {/* Choix des couleurs à droite */}
                                      <div className="flex-1 flex flex-wrap items-center gap-1.5 sm:gap-2">
                                        {product.colors.map((c) => {
                                          const isColorActive = (selectedColor || product.colors[0]?.name) === c.name;
                                          return (
                                            <button
                                              key={c.name}
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleSingleColorSelect(c.name);
                                              }}
                                              className={`group inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs transition-all cursor-pointer select-none ${
                                                isColorActive
                                                  ? 'border-orange-500 bg-orange-50/90 text-orange-950 font-bold ring-2 ring-orange-500/25 shadow-xs'
                                                  : 'border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50 text-neutral-700 font-medium shadow-2xs'
                                              }`}
                                              title={`Couleur : ${c.name}`}
                                            >
                                              <span
                                                className={`w-3.5 h-3.5 rounded-full border shadow-2xs shrink-0 transition-transform ${
                                                  isColorActive
                                                    ? 'ring-2 ring-orange-500/50 scale-110 border-white'
                                                    : 'border-neutral-300 group-hover:scale-105'
                                                }`}
                                                style={{ backgroundColor: c.code }}
                                              />
                                              <span className="text-xs">{c.name}</span>
                                              {isColorActive && (
                                                <span className="w-1.5 h-1.5 rounded-full bg-orange-600 shrink-0" />
                                              )}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  );
                                })()}
                              </div>
                            ) : (
                              <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                  <span className="text-[11px] font-bold text-neutral-700 uppercase tracking-wide">
                                    Couleurs ({offer.quantity} pièces au choix) :
                                  </span>
                                  <span className="text-[10px] text-orange-700 font-semibold bg-orange-50 px-2 py-0.5 rounded border border-orange-200">
                                    Mix de couleurs libre
                                  </span>
                                </div>

                                <div className="space-y-2">
                                  {Array.from({ length: offer.quantity }).map((_, idx) => {
                                    const currentPieceColor =
                                      packColors[idx] ||
                                      product.colors?.[idx % product.colors.length]?.name ||
                                      product.colors?.[0]?.name ||
                                      '';
                                    const currentPieceObj = product.colors?.find(
                                      (c) => c.name === currentPieceColor
                                    );

                                    return (
                                      <div
                                        key={idx}
                                        className="p-2.5 bg-white rounded-xl border border-neutral-200 shadow-2xs space-y-1.5"
                                      >
                                        <span className="text-[11px] font-bold text-neutral-600 uppercase tracking-wide block">
                                          Pièce {idx + 1} :{' '}
                                          <span className="text-orange-600 font-extrabold normal-case text-xs">
                                            {currentPieceColor}
                                          </span>
                                        </span>

                                        <div className="flex items-center gap-2.5 pt-0.5">
                                          {/* Image à gauche sans texte qui change en fonction de la couleur choisie */}
                                          {currentPieceObj?.image && (
                                            <img
                                              src={currentPieceObj.image}
                                              alt={currentPieceColor}
                                              className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg object-cover border border-neutral-200 shadow-2xs shrink-0 bg-white"
                                            />
                                          )}

                                          <div className="flex-1 flex flex-wrap items-center gap-1.5">
                                            {product.colors.map((c) => {
                                              const isColorActive = currentPieceColor === c.name;
                                              return (
                                                <button
                                                  key={c.name}
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    handlePackColorChange(idx, c.name);
                                                  }}
                                                  className={`group inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-xs transition-all cursor-pointer select-none ${
                                                    isColorActive
                                                      ? 'border-orange-500 bg-orange-50/90 text-orange-950 font-bold ring-2 ring-orange-500/25 shadow-xs'
                                                      : 'border-neutral-200 bg-neutral-50/60 hover:border-neutral-300 hover:bg-white text-neutral-700 font-medium'
                                                  }`}
                                                  title={`Pièce ${idx + 1} en ${c.name}`}
                                                >
                                                  <span
                                                    className={`w-3 h-3 rounded-full border shadow-2xs shrink-0 transition-transform ${
                                                      isColorActive
                                                        ? 'ring-1.5 ring-orange-500 scale-105 border-white'
                                                        : 'border-neutral-300 group-hover:scale-105'
                                                    }`}
                                                    style={{ backgroundColor: c.code }}
                                                  />
                                                  <span className="text-[11px] sm:text-xs">{c.name}</span>
                                                </button>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Integrated Size Choice when selected (e.g. S / M / XL) */}
                        {isSelected && !isCustomPack && hasSizes && product.sizes && product.sizes.length > 0 && (
                          <div
                            className="mt-3 pt-2.5 border-t border-orange-200/60 space-y-2.5 animate-fadeIn"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {offer.quantity === 1 ? (
                              <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-bold text-neutral-700 uppercase tracking-wide flex items-center gap-1.5">
                                    <span>Taille au choix :</span>
                                    <span className="text-orange-600 font-extrabold text-xs">
                                      {selectedSize || product.sizes[0]}
                                    </span>
                                  </span>
                                  {product.sizeGuide && product.sizeGuide.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const el = document.getElementById('product-size-guide');
                                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                      }}
                                      className="inline-flex items-center gap-1 text-[10px] font-bold text-[#7A283B] hover:underline cursor-pointer"
                                    >
                                      <Ruler size={12} />
                                      <span>Guide des tailles</span>
                                    </button>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  {product.sizes.map((sz) => {
                                    const isSizeActive = (selectedSize || product.sizes?.[0]) === sz;
                                    return (
                                      <button
                                        key={sz}
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setSelectedSize(sz);
                                          setPackSizes((prev) => ({ ...prev, 0: sz }));
                                        }}
                                        className={`min-w-[3.2rem] px-3.5 py-2 rounded-xl border text-xs font-extrabold tracking-wide transition-all cursor-pointer select-none ${
                                          isSizeActive
                                            ? 'border-orange-500 bg-orange-500 text-white shadow-xs ring-2 ring-orange-500/25'
                                            : 'border-neutral-200 bg-white hover:border-orange-300 hover:bg-orange-50/40 text-neutral-800 shadow-2xs'
                                        }`}
                                      >
                                        {sz}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-bold text-neutral-700 uppercase tracking-wide">
                                    Tailles ({offer.quantity} pièces au choix) :
                                  </span>
                                  {product.sizeGuide && product.sizeGuide.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const el = document.getElementById('product-size-guide');
                                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                      }}
                                      className="inline-flex items-center gap-1 text-[10px] font-bold text-[#7A283B] hover:underline cursor-pointer"
                                    >
                                      <Ruler size={12} />
                                      <span>Guide des tailles</span>
                                    </button>
                                  )}
                                </div>

                                <div className="space-y-2">
                                  {Array.from({ length: offer.quantity }).map((_, idx) => {
                                    const currentPieceSize =
                                      packSizes[idx] ||
                                      product.sizes?.[idx % product.sizes.length] ||
                                      product.sizes?.[0] ||
                                      '';
                                    return (
                                      <div
                                        key={idx}
                                        className="p-2.5 bg-white rounded-xl border border-neutral-200 shadow-2xs flex items-center justify-between gap-2 flex-wrap"
                                      >
                                        <span className="text-[11px] font-bold text-neutral-600 uppercase tracking-wide">
                                          Pièce {idx + 1} :{' '}
                                          <span className="text-orange-600 font-extrabold text-xs">
                                            Taille {currentPieceSize}
                                          </span>
                                        </span>

                                        <div className="flex items-center gap-1.5">
                                          {product.sizes?.map((sz) => {
                                            const isSizeActive = currentPieceSize === sz;
                                            return (
                                              <button
                                                key={sz}
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  setPackSizes((prev) => ({ ...prev, [idx]: sz }));
                                                  if (idx === 0) setSelectedSize(sz);
                                                }}
                                                className={`min-w-[2.5rem] px-2.5 py-1 rounded-lg border text-xs font-extrabold transition-all cursor-pointer select-none ${
                                                  isSizeActive
                                                    ? 'border-orange-500 bg-orange-500 text-white shadow-xs ring-2 ring-orange-500/20'
                                                    : 'border-neutral-200 bg-neutral-50/70 hover:border-orange-300 hover:bg-white text-neutral-800'
                                                }`}
                                              >
                                                {sz}
                                              </button>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* SYSTEM TO COMPLETE THE PACK COMPLET BY CHOOSING PRODUCT VARIANTS (SIMPLE & EASY) */}
              {isCustomPack && (
                <div className="bg-[#FAF7F2] rounded-xl p-3 sm:p-3.5 border border-orange-200/90 shadow-2xs space-y-2.5 animate-fadeIn">
                  <div className="flex items-center justify-between border-b border-orange-100 pb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-800 flex items-center">
                      <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-white text-[9px] font-black mr-1.5 shadow-xs">
                        2
                      </span>
                      Complétez votre pack :
                    </span>
                    <span className="text-[10px] text-orange-700 font-bold bg-orange-100/80 px-2 py-0.5 rounded-full border border-orange-200">
                      {isPackToteBandeaux ? '1 Sac + 2 Bandeaux inclus' : '1 Sac + 1 Visière + 2 Bandeaux inclus'}
                    </span>
                  </div>

                  {/* If Offer is Duo (2 coffrets) */}
                  {currentOffer.quantity > 1 && (
                    <div className="flex gap-2">
                      {Array.from({ length: currentOffer.quantity }).map((_, packIdx) => (
                        <button
                          key={packIdx}
                          type="button"
                          onClick={() => setActivePackIndex(packIdx)}
                          className={`flex-1 py-1.5 px-2 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                            activePackIndex === packIdx
                              ? 'bg-white border-orange-500 text-orange-700 shadow-xs'
                              : 'bg-neutral-100/90 border-neutral-200 text-neutral-600 hover:bg-neutral-200/60'
                          }`}
                        >
                          Coffret {packIdx + 1}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* 4 items with enlarged preview image of selected color and elegant dropdown menus */}
                  <div className="space-y-3">
                    {activePackItems.map((item) => {
                      const currentPackSel = packCustomSelections[activePackIndex] || packCustomSelections[0];
                      const selectedVariant = currentPackSel?.[item.id] || item.defaultVariant;
                      const selectedVariantObj = item.variants.find((v) => v.name === selectedVariant);
                      const selectedImage = selectedVariantObj?.image || item.defaultImage;
                      const isFixed = item.variants.length <= 1;

                      return (
                        <div
                          key={item.id}
                          className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-3.5 border border-neutral-200 shadow-2xs transition-all hover:border-orange-300 hover:shadow-xs"
                        >
                          <div className="flex items-center gap-3 sm:gap-4">
                            {/* Enlarged preview image showing the product in selected color */}
                            <div
                              onClick={() => setActiveImage(selectedImage)}
                              title="Cliquer pour afficher en grand dans la galerie principale"
                              className="relative w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-xl sm:rounded-2xl overflow-hidden border-2 border-neutral-200 shadow-2xs shrink-0 bg-neutral-50 group cursor-pointer transition-all hover:scale-[1.02] hover:border-orange-400"
                            >
                              <img
                                src={selectedImage}
                                alt={`${item.name} - ${selectedVariant}`}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                referrerPolicy="no-referrer"
                              />
                              {selectedVariantObj && (
                                <span
                                  className="absolute bottom-1.5 right-1.5 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border-2 border-white shadow-xs"
                                  style={{ backgroundColor: selectedVariantObj.code }}
                                  title={`Couleur : ${selectedVariant}`}
                                />
                              )}
                              <span className="absolute top-1 left-1 opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 text-white text-[8px] font-bold px-1.5 py-0.5 rounded backdrop-blur-xs">
                                Zoom
                              </span>
                            </div>

                            {/* Product Info & Side-by-Side Variant Selection */}
                            <div className="flex-1 min-w-0 space-y-1.5 sm:space-y-2">
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="text-xs sm:text-sm font-bold text-neutral-900 leading-snug">
                                  {item.name}
                                </span>
                                <span className="text-[10px] sm:text-[11px] font-bold text-orange-800 bg-orange-50 border border-orange-200/80 px-2 py-0.5 rounded-full shrink-0">
                                  {selectedVariant}
                                </span>
                              </div>

                              {!isFixed ? (
                                <div className="space-y-1.5 pt-0.5">
                                  <div className="text-[11px] font-semibold text-neutral-500 flex items-center justify-between">
                                    <span>Choisir la couleur :</span>
                                    <span className="text-[10px] text-orange-600 font-medium">
                                      {item.variants.length} coloris disponibles
                                    </span>
                                  </div>

                                  {/* Side-by-side variant buttons */}
                                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                    {item.variants.map((v) => {
                                      const isVariantActive = selectedVariant === v.name;
                                      return (
                                        <button
                                          key={v.name}
                                          type="button"
                                          onClick={() => handlePackItemSelect(activePackIndex, item.id, v.name)}
                                          className={`group inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg sm:rounded-xl border text-xs transition-all cursor-pointer select-none ${
                                            isVariantActive
                                              ? 'border-orange-500 bg-orange-50 text-orange-950 font-bold ring-2 ring-orange-500/25 shadow-xs'
                                              : 'border-neutral-200 bg-[#FAF7F2]/80 hover:border-neutral-300 hover:bg-white text-neutral-700 font-medium shadow-2xs'
                                          }`}
                                          title={`Sélectionner la couleur ${v.name}`}
                                        >
                                          <span
                                            className={`w-3.5 h-3.5 rounded-full border shadow-2xs shrink-0 transition-transform ${
                                              isVariantActive ? 'ring-1.5 ring-orange-500 scale-105 border-white' : 'border-neutral-300 group-hover:scale-105'
                                            }`}
                                            style={{ backgroundColor: v.code }}
                                          />
                                          <span className="text-[11px] sm:text-xs">{v.name}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              ) : (
                                <div className="text-[11px] sm:text-xs text-emerald-800 font-medium flex items-center gap-1.5 pt-0.5 bg-emerald-50/80 border border-emerald-200/80 rounded-lg sm:rounded-xl px-2.5 py-2">
                                  <CheckCircle size={14} className="shrink-0 text-emerald-600" />
                                  <span>Coloris unique : {item.defaultVariant} (Inclus)</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 2 / 3. SIMPLIFIED EXPRESS DELIVERY FORM */}
              <form onSubmit={handleSubmitOrder} className="space-y-3 pt-2 border-t border-neutral-100">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-700 flex items-center">
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-white text-[9px] font-black mr-1.5 shadow-xs">
                      {isCustomPack ? 3 : 2}
                    </span>
                    Vos coordonnées de livraison :
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* Full Name */}
                  <div>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (formErrors.fullName) setFormErrors((p) => ({ ...p, fullName: '' }));
                      }}
                      placeholder="Nom complet *"
                      className={`w-full px-3 py-2.5 text-[16px] sm:text-sm bg-[#FAF8F5] border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 ${
                        formErrors.fullName ? 'border-red-400 bg-red-50/20' : 'border-neutral-300'
                      }`}
                    />
                    {formErrors.fullName && (
                      <p className="text-[10px] text-red-500 mt-0.5">{formErrors.fullName}</p>
                    )}
                  </div>

                  {/* Phone */}
                  <div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-neutral-500 text-sm font-bold">
                        🇲🇦
                      </div>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (formErrors.phone) setFormErrors((p) => ({ ...p, phone: '' }));
                        }}
                        placeholder="Téléphone (ex: 06 XX XX XX XX) *"
                        className={`w-full pl-8 pr-3 py-2.5 text-[16px] sm:text-sm bg-[#FAF8F5] border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 ${
                          formErrors.phone ? 'border-red-400 bg-red-50/20' : 'border-neutral-300'
                        }`}
                      />
                    </div>
                    {formErrors.phone && (
                      <p className="text-[10px] text-red-500 mt-0.5">{formErrors.phone}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* City */}
                  <div>
                    <input
                      type="text"
                      list="moroccan-cities"
                      value={city}
                      onChange={(e) => {
                        setCity(e.target.value);
                        if (formErrors.city) setFormErrors((p) => ({ ...p, city: '' }));
                      }}
                      placeholder="Ville de livraison (ex: Casablanca, Tanger...) *"
                      className={`w-full px-3 py-2.5 text-[16px] sm:text-sm bg-[#FAF8F5] border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 ${
                        formErrors.city ? 'border-red-400 bg-red-50/20' : 'border-neutral-300'
                      }`}
                    />
                    <datalist id="moroccan-cities">
                      {MOROCCAN_CITIES.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                    {formErrors.city && (
                      <p className="text-[10px] text-red-500 mt-0.5">{formErrors.city}</p>
                    )}
                  </div>

                  {/* Address */}
                  <div>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => {
                        setAddress(e.target.value);
                        if (formErrors.address) setFormErrors((p) => ({ ...p, address: '' }));
                      }}
                      placeholder="Adresse de livraison *"
                      className={`w-full px-3 py-2.5 text-[16px] sm:text-sm bg-[#FAF8F5] border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 ${
                        formErrors.address ? 'border-red-400 bg-red-50/20' : 'border-neutral-300'
                      }`}
                    />
                    {formErrors.address && (
                      <p className="text-[10px] text-red-500 mt-0.5">{formErrors.address}</p>
                    )}
                  </div>
                </div>

                {/* Submit Action */}
                <div className="pt-2">
                  <button
                    id="confirm-order-submit-btn"
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-4 px-4 bg-gradient-to-r from-[#FF6B00] via-[#F97316] to-[#EA580C] hover:from-[#EA580C] hover:via-[#C2410C] hover:to-[#9A3412] text-white text-xs sm:text-sm md:text-base font-black uppercase tracking-wider rounded-xl shadow-lg shadow-orange-500/30 hover:shadow-xl hover:shadow-orange-500/45 transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2 cursor-pointer ring-2 ring-orange-400/30 animate-cta-shake"
                  >
                    {isSubmitting ? (
                      <span>Confirmation en cours...</span>
                    ) : (
                      <>
                        <Truck size={18} />
                        <span>Commander • {currentOffer.totalPrice} MAD (Paiement à la livraison)</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Reassurance footer */}
                <div className="pt-1 flex items-center justify-center gap-3 text-[10px] text-neutral-500">
                  <span className="flex items-center gap-1">
                    <ShieldCheck size={13} className="text-emerald-600" />
                    <span>Vérification à l'ouverture</span>
                  </span>
                  <span>•</span>
                  <span>Échange 14 jours</span>
                </div>
              </form>
                </>
              )}
            </div>

            {/* ================= TABLEAU GUIDE DES TAILLES (AU DESSOUS DU FORMULAIRE DE COMMANDE) ================= */}
            {product.sizeGuide && product.sizeGuide.length > 0 && (
              <section
                id="product-size-guide"
                aria-label="Guide des tailles"
                className="bg-white rounded-2xl border border-neutral-200/90 shadow-xs p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-[#7A283B]/10 text-[#7A283B]">
                      <Ruler size={16} />
                    </div>
                    <div>
                      <h3 className="text-xs sm:text-sm font-black font-heading uppercase text-neutral-900 tracking-wide">
                        Guide des tailles (Coupe Oversize)
                      </h3>
                      <p className="text-[11px] text-neutral-500">
                        Comparez les mesures pour choisir facilement votre taille
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded border border-neutral-200">
                    Mesures en cm
                  </span>
                </div>

                <div className="overflow-x-auto rounded-xl border border-neutral-200">
                  <table className="w-full text-left border-collapse text-[11px] sm:text-xs">
                    <thead>
                      <tr className="bg-[#FAF8F5] text-neutral-800 border-b border-neutral-200">
                        <th className="py-2.5 px-3 font-extrabold uppercase">Taille</th>
                        <th className="py-2.5 px-3 font-bold">Poitrine</th>
                        <th className="py-2.5 px-3 font-bold">Longueur</th>
                        <th className="py-2.5 px-3 font-bold">Manche</th>
                        <th className="py-2.5 px-3 font-bold">Gabarit conseillé</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {product.sizeGuide.map((row) => (
                        <tr key={row.size} className="hover:bg-neutral-50/80 transition-colors">
                          <td className="py-2.5 px-3 font-black text-[#7A283B]">{row.size}</td>
                          <td className="py-2.5 px-3 text-neutral-700">{row.chest}</td>
                          <td className="py-2.5 px-3 text-neutral-700">{row.length}</td>
                          <td className="py-2.5 px-3 text-neutral-700">{row.sleeve}</td>
                          <td className="py-2.5 px-3 text-neutral-700 font-medium">{row.fit}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="text-[11px] text-neutral-600 bg-[#FAF8F5] px-3 py-2.5 rounded-xl border border-neutral-200/70 leading-relaxed">
                  <strong className="text-neutral-800">Conseil coupe oversize :</strong> prenez votre taille habituelle pour conserver le tombé ample signature Oryven, ou une taille en dessous pour un porté plus ajusté.
                </p>
              </section>
            )}

            {/* ================= 4 IMAGES & DESCRIPTIONS SECTION (UNDER ORDER FORM) ================= */}
            {!isCustomPack && (
              <section
                id="product-highlights-gallery"
                aria-label="Détails et points forts en images"
                className="bg-white rounded-2xl border border-neutral-200/90 shadow-xs overflow-hidden"
              >
                <div className="p-5 sm:p-6 text-center border-b border-neutral-100 bg-white">
                  <div className="inline-flex p-2 rounded-xl bg-[#7A283B]/10 text-[#7A283B] mb-2">
                    <Sparkles size={18} />
                  </div>
                  <h3 className="text-base sm:text-lg font-black font-heading uppercase text-neutral-900 tracking-wide">
                    Détails & Atouts en Images
                  </h3>
                  <p className="text-xs text-neutral-500 mt-1 max-w-md mx-auto">
                    Découvrez en grand format la confection, les matières et le confort
                  </p>
                </div>

                <div className="divide-y divide-neutral-200/80">
                  {productHighlights.map((item, idx) => (
                    <div
                      key={idx}
                      id={`highlight-item-${idx + 1}`}
                      className="group bg-white overflow-hidden"
                    >
                      {/* Centered Title Without Numbering */}
                      <div className="px-4 py-3.5 sm:px-6 sm:py-4 bg-white text-center">
                        <h4 className="text-sm sm:text-base md:text-lg font-bold text-neutral-900 tracking-tight font-heading text-center">
                          {item.title}
                        </h4>
                      </div>

                      {/* Full-width Image Covering Entire Width of White Block - Square Format */}
                      <div className="relative aspect-square w-full overflow-hidden bg-neutral-100">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-500 ease-out"
                          referrerPolicy="no-referrer"
                        />
                      </div>

                      {/* Descriptive Text */}
                      <div className="p-4 sm:p-5 sm:pb-6 bg-white text-center">
                        <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed max-w-xl mx-auto">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>

      {/* ================= COMPLÉTEZ VOTRE STYLE (CROSS-SELL / UPSELL SECTION) ================= */}
      <section
        id="complete-your-style"
        aria-label="Complétez votre style"
        className="w-full bg-[#F5F2EB]/70 border-t border-neutral-200/80 mt-14 sm:mt-20 py-12 sm:py-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-100/90 border border-orange-200 text-orange-800 text-[11px] font-bold uppercase tracking-wider mb-3 shadow-2xs">
              <Sparkles size={13} className="text-orange-600" />
              <span>Associations Idéales • Total Look</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black font-heading uppercase text-neutral-900 tracking-tight">
              Complétez votre style
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 mt-2 leading-relaxed">
              Associez vos essentiels Oryven pour une silhouette harmonieuse et élégante, pensée du studio à la ville.
            </p>
          </div>

          {/* Suggested Products Grid (2 par ligne sur mobile, 2 sur tablette, 3 sur desktop) */}
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 xs:gap-3.5 sm:gap-6 lg:gap-8">
            {PRODUCTS.filter((p) => p.id !== product.id && p.slug !== product.slug)
              .slice(0, 3)
              .map((item) => {
                const isWishlisted = wishlistIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    id={`suggested-product-${item.id}`}
                    className="group bg-white rounded-xl sm:rounded-2xl border border-neutral-200/90 hover:border-orange-400/80 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden"
                  >
                    {/* Image Container with link */}
                    <div
                      onClick={() => {
                        if (onSelectProduct) {
                          onSelectProduct(item);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }
                      }}
                      className="relative aspect-square sm:aspect-4/3 w-full bg-neutral-100 overflow-hidden cursor-pointer"
                    >
                      {/* Badge */}
                      {item.badge && (
                        <span className="absolute top-2 left-2 sm:top-3 sm:left-3 z-10 bg-neutral-900/90 backdrop-blur-xs text-white text-[9px] sm:text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-md shadow-xs">
                          {item.badge}
                        </span>
                      )}

                      {/* Wishlist Button */}
                      {onToggleWishlist && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleWishlist(item);
                          }}
                          aria-label="Ajouter aux favoris"
                          className={`absolute top-2 right-2 sm:top-3 sm:right-3 z-10 p-1.5 sm:p-2 rounded-full backdrop-blur-xs transition-colors shadow-xs ${
                            isWishlisted
                              ? 'bg-[#7A283B] text-white'
                              : 'bg-white/90 text-neutral-600 hover:bg-white hover:text-black'
                          }`}
                        >
                          <Heart
                            size={12}
                            className={`sm:w-3.5 sm:h-3.5 ${isWishlisted ? 'fill-current' : ''}`}
                          />
                        </button>
                      )}

                      {/* Main Image */}
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />

                      {/* Hover Overlay */}
                      <div className="absolute inset-0 bg-black/15 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                        <span className="px-3.5 py-1.5 bg-white/95 text-neutral-900 text-xs font-bold uppercase tracking-wider rounded-full shadow-md flex items-center gap-1.5">
                          <span>Découvrir</span>
                          <ArrowRight size={13} />
                        </span>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-2.5 sm:p-5 flex-1 flex flex-col justify-between space-y-2 sm:space-y-3.5">
                      <div className="space-y-1 sm:space-y-1.5">
                        {/* Rating */}
                        <div className="flex items-center gap-1 text-amber-500 text-[10px] sm:text-[11px]">
                          <div className="flex items-center">
                            {[...Array(5)].map((_, i) => (
                              <Star key={i} size={10} className="fill-current text-amber-400 sm:w-[11px] sm:h-[11px]" />
                            ))}
                          </div>
                          <span className="text-neutral-500 text-[9px] sm:text-[10px] font-medium ml-0.5 sm:ml-1">
                            ({item.reviewCount})
                          </span>
                        </div>

                        {/* Title */}
                        <h3
                          onClick={() => {
                            if (onSelectProduct) {
                              onSelectProduct(item);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }
                          }}
                          className="text-xs sm:text-base font-bold text-neutral-900 group-hover:text-orange-600 transition-colors cursor-pointer line-clamp-1 font-heading"
                        >
                          {item.name}
                        </h3>

                        {/* Subtitle */}
                        <p className="text-[11px] sm:text-xs text-neutral-500 line-clamp-1 sm:line-clamp-2 leading-relaxed">
                          {item.subtitle}
                        </p>

                        {/* Color swatches */}
                        {item.colors && item.colors.length > 1 && (
                          <div className="flex items-center gap-1 sm:gap-1.5 pt-0.5 sm:pt-1">
                            <span className="hidden xs:inline text-[10px] text-neutral-400 font-medium">Couleurs :</span>
                            <div className="flex items-center gap-1">
                              {item.colors.map((c) => (
                                <span
                                  key={c.name}
                                  title={c.name}
                                  style={{ backgroundColor: c.code }}
                                  className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 rounded-full border border-neutral-300 shadow-2xs inline-block"
                                />
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Price & Action Button */}
                      <div className="pt-2 sm:pt-3 border-t border-neutral-100 flex flex-col xs:flex-row xs:items-center justify-between gap-1.5 sm:gap-2">
                        <div>
                          <div className="flex items-baseline gap-1 sm:gap-1.5">
                            <span className="text-sm sm:text-lg font-black text-neutral-900">
                              {item.price} <span className="text-[10px] sm:text-xs font-bold text-orange-600">MAD</span>
                            </span>
                            {item.originalPrice && (
                              <span className="text-[10px] sm:text-xs text-neutral-400 line-through">
                                {item.originalPrice}
                              </span>
                            )}
                          </div>
                          <span className="text-[9px] sm:text-[10px] text-emerald-600 font-semibold block leading-tight">
                            En stock
                          </span>
                        </div>

                        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 mt-0.5 xs:mt-0">
                          <button
                            type="button"
                            onClick={() => {
                              const defaultOffer = item.offers[0];
                              const defaultColors = item.colors && item.colors.length > 0 ? [item.colors[0].name] : [];
                              onAddToCart(item, defaultOffer, defaultColors);
                            }}
                            className="flex-1 xs:flex-initial px-2 sm:px-3 py-1.5 sm:py-2 bg-gradient-to-r from-orange-500 via-orange-600 to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold tracking-wide flex items-center justify-center gap-1 sm:gap-1.5 shadow-xs hover:shadow-md transition-all active:scale-95 cursor-pointer"
                            title="Ajouter au panier"
                          >
                            <ShoppingBag size={12} className="sm:w-[13px] sm:h-[13px]" />
                            <span className="xs:inline sm:inline">Ajouter</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (onSelectProduct) {
                                onSelectProduct(item);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }
                            }}
                            className="p-1.5 sm:p-2 border border-neutral-200 hover:border-neutral-400 text-neutral-700 hover:text-black rounded-lg sm:rounded-xl text-xs transition-colors cursor-pointer bg-neutral-50 hover:bg-white"
                            title="Voir la fiche détaillée"
                          >
                            <ArrowRight size={13} className="sm:w-[14px] sm:h-[14px]" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </section>
    </div>
  );
};
