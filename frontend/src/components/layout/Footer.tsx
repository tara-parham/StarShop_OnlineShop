import { Link, type LinkProps } from "react-router-dom";
import { useShop } from "../../context/ShopContext";

function FooterLink(props: LinkProps) {
  return <Link {...props} state={{ scrollToTop: true }} />;
}

export function Footer() {
  const { settings } = useShop();
  return (
    <footer className="bg-gray-900 text-gray-300 mt-8 sm:mt-12 border-t border-gray-800">
      <div className="store-container py-10 sm:py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-8 lg:gap-12">
          <div className="col-span-2 sm:col-span-1 space-y-3">
            <h3 className="text-lg font-bold text-white tracking-wider">
              {settings?.storeName || "StarShop"} ✨
            </h3>
            <p className="text-sm text-gray-400 leading-relaxed">
              Curating the finest beauty and skincare products for your
              everlasting glow.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-white mb-3">Quick Access</h4>
            <ul className="space-y-2 text-gray-400 text-sm">
              <li>
                <FooterLink to="/" className="hover:text-primary transition">
                  Home
                </FooterLink>
              </li>
              <li>
                <FooterLink to="/products" className="hover:text-primary transition">
                  Products
                </FooterLink>
              </li>
              <li>
                <FooterLink
                  to="/collections"
                  className="hover:text-primary transition"
                >
                  Our Collection
                </FooterLink>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-white mb-3">Categories</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>
                <FooterLink
                  to="/products?Category=Skin Care"
                  className="hover:text-primary transition"
                >
                  Skin Care
                </FooterLink>
              </li>
              <li>
                <FooterLink
                  to="/products?Category=Cosmetics"
                  className="hover:text-primary transition"
                >
                  Makeup / Cosmetics
                </FooterLink>
              </li>
              <li>
                <FooterLink
                  to="/products?Category=Hair Care"
                  className="hover:text-pink-400 transition"
                >
                  Hair Care
                </FooterLink>
              </li>
              <li>
                <FooterLink
                  to="/products?Category=Self Care"
                  className="hover:text-primary transition"
                >
                  Personal Care
                </FooterLink>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-white mb-3">Contact Us</h4>
            <p className="text-sm text-gray-400">
              We’re here to help with your beauty routine.
            </p>
            <p className="text-sm text-gray-400 mt-2 wrap-break-word">
              {settings?.contactEmail && (
                <a href={`mailto:${settings.contactEmail}`}>
                  {settings.contactEmail}
                </a>
              )}
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center gap-y-2 border-t border-gray-800 pt-4 text-center text-sm sm:flex-row sm:justify-between sm:gap-x-6 sm:text-left">
          <p className="text-gray-400">
            © {new Date().getFullYear()} {settings?.storeName || "StarShop"}.
            All rights reserved.
          </p>
          <nav
            aria-label="Store information"
            className="flex flex-wrap items-center justify-center gap-x-5 sm:justify-end"
          >
            <FooterLink
              to="/shipping-returns"
              className="inline-flex min-h-11 items-center underline decoration-gray-500 underline-offset-4 hover:text-white"
            >
              Shipping &amp; Returns
            </FooterLink>
            <FooterLink
              to="/privacy-notice"
              className="inline-flex min-h-11 items-center underline decoration-gray-500 underline-offset-4 hover:text-white"
            >
              Privacy Notice
            </FooterLink>
          </nav>
        </div>
      </div>
    </footer>
  );
}
