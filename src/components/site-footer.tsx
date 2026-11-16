import Link from "next/link";
import { LanguageSwitcher } from "@/components/language-switcher";
import { CountrySelector } from "@/components/country-selector";

export function SiteFooter() {
  return (
    <footer className="border-t border-neutral-200 bg-neutral-900">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Multi-column footer grid */}
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:grid-cols-5">
          {/* Brand column */}
          <div className="col-span-2 sm:col-span-4 lg:col-span-1 mb-4 lg:mb-0">
            <Link href="/" className="text-lg font-bold text-white">
              DecaJobs
            </Link>
            <p className="mt-2 text-sm text-neutral-400 max-w-xs">
              AI-powered job portal that delivers 10 perfectly matched jobs to
              your inbox every morning. Stop scrolling, start applying.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <Link
                href="/#subscribe"
                rel="nofollow"
                className="inline-flex items-center gap-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-2.5 py-1 text-xs transition-colors"
                title="Get WhatsApp job alerts"
              >
                <span>💬</span> WhatsApp
              </Link>
            </div>
          </div>

          {/* Product */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
              Product
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/how-it-works" className="text-neutral-400 hover:text-white transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="text-neutral-400 hover:text-white transition-colors">
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="/jobs" className="text-neutral-400 hover:text-white transition-colors">
                  Browse Jobs
                </Link>
              </li>
              <li>
                <Link href="/us" className="text-neutral-400 hover:text-white transition-colors font-medium text-primary-400">
                  🇺🇸 US Tech Jobs
                </Link>
              </li>
              <li>
                <Link href="/uk" className="text-neutral-400 hover:text-white transition-colors">
                  🇬🇧 UK Tech Jobs
                </Link>
              </li>
              <li>
                <Link href="/ae" className="text-neutral-400 hover:text-white transition-colors">
                  🇦🇪 UAE &amp; Gulf Jobs
                </Link>
              </li>
              <li>
                <Link href="/jobs/remote" className="text-neutral-400 hover:text-white transition-colors">
                  Remote Jobs
                </Link>
              </li>
              <li>
                <Link href="/news" className="text-neutral-400 hover:text-white transition-colors">
                  Tech &amp; Hiring News
                </Link>
              </li>
              <li>
                <Link href="/blog" className="text-neutral-400 hover:text-white transition-colors">
                  Career Blog &amp; Daily Updates
                </Link>
              </li>
              <li>
                <Link href="/faq" className="text-neutral-400 hover:text-white transition-colors">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
              Company
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/about" className="text-neutral-400 hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-neutral-400 hover:text-white transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/blog/editorial-policy" className="text-neutral-400 hover:text-white transition-colors">
                  Editorial Policy
                </Link>
              </li>
              <li>
                <Link href="/blog/author/anup-behera" className="text-neutral-400 hover:text-white transition-colors">
                  Founder &amp; Author
                </Link>
              </li>
              <li>
                <Link href="/employer/register" className="text-neutral-400 hover:text-white transition-colors">
                  Post Jobs (Free)
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
              Legal
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/privacy" className="text-neutral-400 hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-neutral-400 hover:text-white transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link href="/request-removal" className="text-neutral-400 hover:text-white transition-colors">
                  Removal &amp; Takedown Request
                </Link>
              </li>
              <li>
                <Link href="/disclaimer" className="text-neutral-400 hover:text-white transition-colors">
                  Disclaimer
                </Link>
              </li>
              <li>
                <Link href="/accessibility" className="text-neutral-400 hover:text-white transition-colors">
                  Accessibility
                </Link>
              </li>
            </ul>
          </div>

          {/* Free Tools */}
          <div className="col-span-2 sm:col-span-1">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
              Free Tools
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/tools/us-salary-calculator" className="text-neutral-400 hover:text-white transition-colors font-medium text-primary-400">
                  🇺🇸 US Paycheck Calculator
                </Link>
              </li>
              <li>
                <Link href="/tools/resume-checker" className="text-neutral-400 hover:text-white transition-colors">
                  Resume Checker
                </Link>
              </li>
              <li>
                <Link href="/tools/salary-calculator" className="text-neutral-400 hover:text-white transition-colors">
                  Salary Calculator
                </Link>
              </li>
              <li>
                <Link href="/tools/uk-salary-calculator" className="text-neutral-400 hover:text-white transition-colors">
                  UK Salary Calculator
                </Link>
              </li>
              <li>
                <Link href="/tools/interview-questions" className="text-neutral-400 hover:text-white transition-colors">
                  Interview Prep
                </Link>
              </li>
              <li>
                <Link href="/tools/cover-letter-generator" className="text-neutral-400 hover:text-white transition-colors">
                  Cover Letter Generator
                </Link>
              </li>
              <li>
                <Link href="/tools/job-scam-detector" className="text-neutral-400 hover:text-white transition-colors">
                  Job Scam Detector
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Popular Categories & City Hubs for SEO and Discovery */}
        <div className="mt-10 border-t border-neutral-800 pt-8 space-y-6">
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
              Popular Job Categories
            </h4>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-neutral-400">
              <Link href="/jobs/category/software-engineering" className="hover:text-white transition-colors">
                Software Engineering
              </Link>
              <span className="text-neutral-700">•</span>
              <Link href="/jobs/category/data-analytics" className="hover:text-white transition-colors">
                Data &amp; Analytics
              </Link>
              <span className="text-neutral-700">•</span>
              <Link href="/jobs/category/devops-cloud" className="hover:text-white transition-colors">
                DevOps &amp; Cloud
              </Link>
              <span className="text-neutral-700">•</span>
              <Link href="/jobs/category/product-design" className="hover:text-white transition-colors">
                Product &amp; Design
              </Link>
              <span className="text-neutral-700">•</span>
              <Link href="/jobs/category/customer-support" className="hover:text-white transition-colors">
                Customer Support
              </Link>
              <span className="text-neutral-700">•</span>
              <Link href="/jobs/category/marketing-sales" className="hover:text-white transition-colors">
                Marketing &amp; Sales
              </Link>
              <span className="text-neutral-700">•</span>
              <Link href="/jobs/fresher" className="hover:text-white transition-colors font-medium text-primary-400">
                Fresher &amp; Graduate Jobs
              </Link>
              <span className="text-neutral-700">•</span>
              <Link href="/jobs/remote" className="hover:text-white transition-colors font-medium text-emerald-400">
                Remote Worldwide
              </Link>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
              Top Tech Job Locations
            </h4>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-neutral-400">
              <Link href="/jobs/location/san-francisco" className="hover:text-white transition-colors">
                San Francisco, CA
              </Link>
              <span className="text-neutral-700">•</span>
              <Link href="/jobs/location/london" className="hover:text-white transition-colors">
                London, UK
              </Link>
              <span className="text-neutral-700">•</span>
              <Link href="/jobs/location/new-york" className="hover:text-white transition-colors">
                New York, NY
              </Link>
              <span className="text-neutral-700">•</span>
              <Link href="/jobs/location/bangalore" className="hover:text-white transition-colors">
                Bangalore, India
              </Link>
              <span className="text-neutral-700">•</span>
              <Link href="/jobs/location/singapore" className="hover:text-white transition-colors">
                Singapore
              </Link>
              <span className="text-neutral-700">•</span>
              <Link href="/jobs/location/berlin" className="hover:text-white transition-colors">
                Berlin, Germany
              </Link>
              <span className="text-neutral-700">•</span>
              <Link href="/jobs/location/toronto" className="hover:text-white transition-colors">
                Toronto, Canada
              </Link>
              <span className="text-neutral-700">•</span>
              <Link href="/jobs/country/ae" className="hover:text-white transition-colors">
                Dubai &amp; UAE
              </Link>
              <span className="text-neutral-700">•</span>
              <Link href="/jobs/location/seattle" className="hover:text-white transition-colors">
                Seattle, WA
              </Link>
              <span className="text-neutral-700">•</span>
              <Link href="/jobs/location/austin" className="hover:text-white transition-colors">
                Austin, TX
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 border-t border-neutral-800 pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-xs text-neutral-500">
            &copy; {new Date().getFullYear()} DecaJobs. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-neutral-500">
              Serving candidates across the United States, India, UK, UAE &amp; Gulf, and global remote hubs
            </span>
            <CountrySelector variant="footer" />
            <LanguageSwitcher variant="footer" />
          </div>
        </div>
      </div>
    </footer>
  );
}
