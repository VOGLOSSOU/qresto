import '@/styles/product-pages.css';

export function ProductCredit() {
  return <span className="qr-product-credit">QResto, un produit de <a href="https://junaeats.com">Juna Eats</a>.</span>;
}

export function ProductFooter() {
  return <footer className="qr-product-footer no-print">
    <div><span>© {new Date().getFullYear()} Juna QResto</span><ProductCredit /></div>
  </footer>;
}
