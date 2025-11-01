/**
 * Mobile Menu Toggle for Buyer and Seller Navbar
 */
document.addEventListener("DOMContentLoaded", function () {
  // Buyer Navbar
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const buyerNavActions = document.getElementById("buyerNavActions");

  if (mobileMenuBtn && buyerNavActions) {
    mobileMenuBtn.addEventListener("click", function () {
      // Toggle active class on button (for animation)
      mobileMenuBtn.classList.toggle("active");

      // Toggle active class on nav actions (to show/hide menu)
      buyerNavActions.classList.toggle("active");

      // Prevent body scroll when menu is open
      if (buyerNavActions.classList.contains("active")) {
        document.body.style.overflow = "hidden";
      } else {
        document.body.style.overflow = "";
      }
    });

    // Close menu when clicking outside
    document.addEventListener("click", function (event) {
      const isClickInsideMenu = buyerNavActions.contains(event.target);
      const isClickOnButton = mobileMenuBtn.contains(event.target);

      if (!isClickInsideMenu && !isClickOnButton && buyerNavActions.classList.contains("active")) {
        mobileMenuBtn.classList.remove("active");
        buyerNavActions.classList.remove("active");
        document.body.style.overflow = "";
      }
    });

    // Close menu on window resize to desktop size
    window.addEventListener("resize", function () {
      if (window.innerWidth > 768) {
        mobileMenuBtn.classList.remove("active");
        buyerNavActions.classList.remove("active");
        document.body.style.overflow = "";
      }
    });
  }

  // Seller Navbar
  const sellerMobileMenuBtn = document.getElementById("sellerMobileMenuBtn");
  const sellerNavContent = document.getElementById("sellerNavContent");

  if (sellerMobileMenuBtn && sellerNavContent) {
    sellerMobileMenuBtn.addEventListener("click", function () {
      // Toggle active class on button (for animation)
      sellerMobileMenuBtn.classList.toggle("active");

      // Toggle active class on nav content (to show/hide menu)
      sellerNavContent.classList.toggle("active");

      // Prevent body scroll when menu is open
      if (sellerNavContent.classList.contains("active")) {
        document.body.style.overflow = "hidden";
      } else {
        document.body.style.overflow = "";
      }
    });

    // Close menu when clicking outside
    document.addEventListener("click", function (event) {
      const isClickInsideMenu = sellerNavContent.contains(event.target);
      const isClickOnButton = sellerMobileMenuBtn.contains(event.target);

      if (!isClickInsideMenu && !isClickOnButton && sellerNavContent.classList.contains("active")) {
        sellerMobileMenuBtn.classList.remove("active");
        sellerNavContent.classList.remove("active");
        document.body.style.overflow = "";
      }
    });

    // Close menu on window resize to desktop size
    window.addEventListener("resize", function () {
      if (window.innerWidth > 768) {
        sellerMobileMenuBtn.classList.remove("active");
        sellerNavContent.classList.remove("active");
        document.body.style.overflow = "";
      }
    });
  }
});
