# Milestone 3: launch checks

Prepared by: Thomas Darby
Date: December 17, 2026

This note covers the launch of the website on GlobalSpineEvidence.org and the handover guide in `README.md`. I checked the domains and certificates on December 17, 2026, then checked indexing after switching it on. Once your final bullet went live, I checked the public pages and searches again. I also ran the automated tests on a local copy of the final code.

## The address and the padlock

The site's address is https://globalspineevidence.org. It is served by your Vercel project `global-spine-evidence`, from the `main` branch of your GitHub repository.

Each of the four names has its own certificate from Let's Encrypt, valid until March 17, 2027:

- globalspineevidence.org
- www.globalspineevidence.org
- globalspineevidence.com
- www.globalspineevidence.com

Vercel renews these certificates by itself before they expire, as long as the DNS records at Namecheap keep pointing at Vercel.

The other three names send visitors to https://globalspineevidence.org with a permanent redirect, and the page is kept: www.globalspineevidence.com/videos opens https://globalspineevidence.org/videos. An address typed with `http://` is moved to `https://` the same way.

## Search engines

Search engines may now index https://globalspineevidence.org. Its public pages allow indexing, and `robots.txt` asks search engines to skip only the internal service that supplies surgeon name suggestions.

The Vercel address, global-spine-evidence.vercel.app, and the admin pages tell search engines not to index them. A search engine only follows that instruction on a page it is allowed to read, which is why, with this submission, `robots.txt` no longer closes the admin pages to them. The www and .com names redirect to GlobalSpineEvidence.org, which tells Google that this is the address to use. It can take Google a few days or more to start showing the pages.

The README's section "The live site and the two domains" says how to pause indexing if you ever need to.

## The live site

On the live address, every page loads: the home page with the three search tabs, a surgeon's page, the videos, the pocket card, the Evidence Library, Nominate a Surgeon, About Dr. Ferree, the Medical Disclaimer and the admin sign-in page. A search by name (Ferree), a Tab 2 search and a Tab 3 search for ZIP code 45202 all answer from your Supabase project.

Your December 16 content is on the live pages: the Scandinavian benchmarks bullet, the 7-part video series, the pocket card questions, the Evidence Library trials and registries, the Nominate a Surgeon intro and the About page. Your December 17 bullet, "How procedure volume and ratio work together (skill + judgment)", is the second bullet of How to Read These Numbers, worded exactly as you sent it, and shows in the same box on the surgeon pages.

I also opened the main pages on the live address at phone (390 pixels wide), iPad (820) and desktop (1280) sizes. No page scrolls sideways, the smallest text is 18px, every text box and button is at least 56px tall, and the browser reported no errors. The phone menu opens and closes, and the pocket card still prints on one US Letter page.

On the final code, 228 browser tests (76 at each of the three sizes, including the accessibility scans) and 80 unit tests pass.

## The handover guide

The "Handover guide" at the top of `README.md` is written for you and for whoever looks after the site later. It covers what you own and where it lives (GitHub, Vercel, Supabase, Namecheap and Resend), the domains and the padlock, adding videos and evidence items, the nominations, the yearly Medicare update, changing the wording, the settings in Vercel, what it costs, what to do if something goes wrong, and how to bring in another developer. The technical reference for a developer follows it.

## Still on your side

None of these stops the live site from working.

- The admin page needs a sign-in for you. Once you send the email you'd like to use, the account can be created and added to the admin list, as the README's "Admin sign-in" section describes.
- Emailing nominations needs your Resend key and inbox address in Vercel. The README's "Settings in Vercel" explains when you also need to verify a sending domain. Until then, nominations are saved and listed on the admin page.
- The "Start yearly update" button on the admin page needs a GitHub token in Vercel. Without it, the page shows two plain steps for starting the update from GitHub instead. The yearly update itself already runs on GitHub on June 15.
- In Namecheap's Domain List, check that Auto-Renew is on for both domains, which are paid up to December 12, 2027.

The texts that still hold draft wording, the mission paragraph on the home page and the decompression-focused label, are listed in `content/README.md`.
