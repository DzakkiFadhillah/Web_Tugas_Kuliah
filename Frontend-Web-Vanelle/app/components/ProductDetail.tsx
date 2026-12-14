'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Product } from '../../lib/products';
import { money } from '../../lib/products';
import { useStore } from './StoreProvider';
import { Icon } from './Icons';

type Photo = { src: string; label: string };

export function ProductDetail({ product }: { product: Product }) {
  const defaultSize = product.slug === 'vanilla-beans' ? '25 g'
    : product.slug === 'vanilla-extract' ? '250 mL'
    : product.slug === 'vanilla-paste' ? '200 g'
    : product.slug === 'vanilla-powder' ? '100 g'
    : product.slug === 'vanilla-syrup' ? '250 mL' : '200 g';

  const [size, setSize] = useState(defaultSize);
  const [grade, setGrade] = useState(product.grade?.[1]?.label ?? '');
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<'Description' | 'Usage' | 'Storage'>('Description');
  const [gradeOpen, setGradeOpen] = useState(false);
  const [added, setAdded] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);
  const gradeHelpId = useId();
  const { addItem, buyNow } = useStore();
  const router = useRouter();

  const basePrice = product.sizes.find(v => v.label === size)?.price ?? product.sizes[0].price;
  const factor = product.grade?.find(g => g.label === grade)?.multiplier ?? 1;
  const price = Math.round(basePrice * factor * 100) / 100;

  // Every product has its own gallery. Photography is concept imagery, not
  // a claim that these are photos of stock available for shipment.
  const galleries: Record<string, Photo[]> = {
    'vanilla-beans': [
      { src: '/vanelle/beans-gallery-01.webp', label: 'Whole vanilla beans' },
      { src: '/vanelle/beans-gallery-02.webp', label: 'Vanilla beans on textured linen' },
      { src: '/vanelle/beans-gallery-03.webp', label: 'Close-up of cured vanilla pods' },
    ],
    'vanilla-extract': [
      { src: '/vanelle/extract-gallery-01.webp', label: 'Vanilla extract bottle' },
      { src: '/vanelle/extract-gallery-02.webp', label: 'Vanilla extract and dropper' },
      { src: '/vanelle/extract-gallery-03.webp', label: 'Vanilla extract in an amber bottle' },
    ],
    'vanilla-paste': [
      { src: '/vanelle/paste-gallery-01.webp', label: 'Vanilla paste jar' },
      { src: '/vanelle/paste-gallery-02.webp', label: 'Vanilla paste texture and spoon' },
      { src: '/vanelle/paste-gallery-03.webp', label: 'Vanilla paste jar and serving spoon' },
    ],
    'vanilla-powder': [
      { src: '/vanelle/powder-gallery-01.webp', label: 'Ground vanilla powder in a bowl' },
      { src: '/vanelle/powder-gallery-02.webp', label: 'Vanilla powder jar and loose powder' },
      { src: '/vanelle/powder-gallery-03.webp', label: 'Vanilla powder packaging' },
    ],
    'vanilla-syrup': [
      { src: '/vanelle/syrup-gallery-01.webp', label: 'Vanilla syrup bottle' },
      { src: '/vanelle/syrup-gallery-02.webp', label: 'Vanilla syrup alternative composition' },
      { src: '/vanelle/syrup-gallery-03.webp', label: 'Vanilla syrup and botanical ingredients' },
    ],
    'vanilla-sugar': [
      { src: '/vanelle/sugar-gallery-01.webp', label: 'Vanilla sugar jar' },
      { src: '/vanelle/sugar-gallery-02.webp', label: 'Vanilla sugar packaging and flower' },
      { src: '/vanelle/sugar-gallery-03.webp', label: 'Vanilla sugar packaging close-up' },
    ],
  };
  const photos = galleries[product.slug] || [{ src: product.image, label: product.name }];

  const selectedItem = () => ({
      key: `${product.slug}:${grade}:${size}`,
      slug: product.slug,
      name: product.name,
      image: product.image,
      grade: grade || undefined,
      size,
      qty,
      unitPrice: price,
    });

  const onBuyNow = () => {
    buyNow(selectedItem());
    router.push('/checkout?buy=now');
  };

  const onAdd = () => {
    addItem({
      key: `${product.slug}:${grade}:${size}`,
      slug: product.slug,
      name: product.name,
      image: product.image,
      grade: grade || undefined,
      size,
      qty,
      unitPrice: price,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 3000);
  };

  return <>
    <div className="detail-top">
      <div className="gallery">
        <div className="gallery-main">
          <img key={selectedImage} className="v-gallery-swap" src={photos[selectedImage]?.src ?? photos[0].src} alt={photos[selectedImage]?.label ?? photos[0].label} />
        </div>
        {photos.length > 1 && <div className="thumb-rail" aria-label="Product photos">
          {photos.map((photo, i) => <button
            key={photo.src}
            type="button"
            className={selectedImage === i ? 'active' : ''}
            onClick={() => setSelectedImage(i)}
            aria-label={'Show photo ' + (i + 1) + ': ' + photo.label}
            aria-pressed={selectedImage === i}
          ><img src={photo.src} alt="" /></button>)}
        </div>}
      </div>

      <div className="product-options">
        <p className="eyebrow">Vanelle Collection</p>
        <h1>{product.name}</h1>
        <p className="product-tagline">{product.description}</p>
        <div className="product-price-line"><strong>{money(price)}</strong><span>{size}{grade ? ' · ' + grade : ''}</span></div>

        <div className="selectors">
          {product.grade && <fieldset>
            <legend>Grade</legend>
            <div className="choice-row">{product.grade.map(g => <button
              type="button" key={g.label}
              className={'choice' + (grade === g.label ? ' selected' : '')}
              onClick={() => setGrade(g.label)}
              aria-pressed={grade === g.label}
            >{g.label}</button>)}</div>
            <button
              type="button"
              className="grade-explain-trigger"
              aria-expanded={gradeOpen}
              aria-controls={gradeHelpId}
              onClick={() => setGradeOpen(open => !open)}
            >{gradeOpen ? 'Hide grade comparison' : 'What is the difference between Grade A and B?'} <Icon name="chevron" size={15}/></button>
          </fieldset>}
          <fieldset>
            <legend>Net {size.includes('mL') || size.includes('L') ? 'Volume' : 'Weight'}</legend>
            <div className="choice-row">{product.sizes.map(s => <button
              type="button" key={s.label}
              className={'choice' + (size === s.label ? ' selected' : '')}
              onClick={() => setSize(s.label)}
              aria-pressed={size === s.label}
            >{s.label}</button>)}</div>
          </fieldset>
        </div>

        {product.grade && <div id={gradeHelpId} className="grade-note" hidden={!gradeOpen}>
          <strong>Choosing your vanilla beans</strong>
          <p><b>Grade A:</b> typically more moist and flexible, often selected for direct culinary use.</p>
          <p><b>Grade B:</b> typically drier, often selected for extracts and infusions.</p>
          <p>Grading criteria can vary between suppliers.</p>
        </div>}

        <div className="buy-actions">
          <div className="quantity-wrap"><label htmlFor="detail-quantity">Quantity</label>
            <div className="quantity-control">
              <button type="button" aria-label="Decrease quantity" disabled={qty === 1} onClick={() => setQty(v => Math.max(1, v - 1))}><Icon name="minus" size={16}/></button>
              <output id="detail-quantity">{qty}</output>
              <button type="button" aria-label="Increase quantity" disabled={qty === 99} onClick={() => setQty(v => Math.min(99, v + 1))}><Icon name="plus" size={16}/></button>
            </div>
          </div>
          <div className="purchase-buttons">
            <button type="button" className="btn btn-outline buy-now" onClick={onBuyNow}>Buy Now</button>
            <button type="button" className="btn btn-brown add-cart" onClick={onAdd}><Icon name="bag" size={17}/> Add to Cart</button>
          </div>
        </div>
        {added && <div className="add-feedback" role="status"><Icon name="check" size={18}/> Added to your cart. <button onClick={() => router.push('/cart')}>View Cart</button></div>}
      </div>
    </div>

    <div className="detail-lower">
      <div className="detail-tabs" role="tablist" aria-label="Product information">
        {(['Description', 'Usage', 'Storage'] as const).map(t => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={tab === t ? 'selected' : ''}>{t}</button>)}
      </div>
      <div key={tab} role="tabpanel" className="detail-tab-body v-tab-enter">{tab === 'Description' ? product.detail : tab === 'Usage' ? product.usage : product.storage}</div>
      <Link className="detail-back" href="/shop"><Icon name="back" size={17}/> Back to Shop</Link>
    </div>
  </>;
}
