import Link from 'next/link';
import type { Product } from '../../lib/products';
import { money } from '../../lib/products';
import { Icon } from './Icons';

// Home uses wide photographs composed for horizontal cards. The full Shop
// keeps its separate, vertical 4:5 product photos.
const homepagePhotos: Record<string, string> = {
  'vanilla-beans': '/vanelle/home-beans-horizontal.webp',
  'vanilla-extract': '/vanelle/home-extract-horizontal.webp',
  'vanilla-paste': '/vanelle/home-paste-horizontal.webp',
};

export function ProductCard({ product, featured = false }: { product: Product; featured?: boolean }) {
  const size = product.slug === 'vanilla-beans' ? '25 g · Grade B'
    : product.sizes.find(s => s.price === (product.slug === 'vanilla-extract' ? 24.9
      : product.slug === 'vanilla-paste' ? 29.9
      : product.slug === 'vanilla-powder' ? 19.9
      : product.slug === 'vanilla-syrup' ? 17.9 : 14.9))?.label ?? product.sizes[0].label;
  const price = product.sizes.find(s => s.label === size)?.price ?? product.sizes[0].price;
  const photo = featured ? (homepagePhotos[product.slug] ?? product.image) : product.image;

  return (
    <Link className={'product-card' + (featured ? ' is-featured' : '')}
      href={'/shop/' + product.slug} aria-label={'View ' + product.name + ' details'}>
      <div className="product-card-photo">
        <img src={photo} alt={product.name + ' product photograph'} loading="lazy" />
      </div>
      <div className="product-card-body">
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        {!featured && <div className="product-card-bottom">
          <span className="product-size">{size}</span><strong>{money(price)}</strong>
        </div>}
        <span className="product-arrow" aria-hidden="true"><Icon name="arrow" size={17}/></span>
      </div>
    </Link>
  );
}
