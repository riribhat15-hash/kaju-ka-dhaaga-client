document.addEventListener('DOMContentLoaded', () => {
    // --- 1. Product Carousel Initialization ---
    const carousels = document.querySelectorAll('[data-carousel]');

    carousels.forEach(carousel => {
        const track = carousel.querySelector('.carousel-track');
        const slides = carousel.querySelectorAll('.carousel-slide');
        const prevBtn = carousel.querySelector('.carousel-btn.prev');
        const nextBtn = carousel.querySelector('.carousel-btn.next');
        const dotsContainer = carousel.querySelector('.carousel-dots');
        
        let currentIndex = 0;
        const totalSlides = slides.length;
        if (totalSlides <= 1) return;

        // Create indicator dots
        dotsContainer.innerHTML = '';
        slides.forEach((_, i) => {
            const dot = document.createElement('div');
            dot.classList.add('dot');
            if (i === 0) dot.classList.add('active');
            dot.addEventListener('click', (e) => {
                e.stopPropagation();
                goToSlide(i);
            });
            dotsContainer.appendChild(dot);
        });

        const dots = dotsContainer.querySelectorAll('.dot');

        function updateCarousel() {
            track.style.transform = `translateX(-${currentIndex * 100}%)`;
            dots.forEach((dot, i) => {
                dot.classList.toggle('active', i === currentIndex);
            });
        }

        function goToSlide(index) {
            if (index < 0) {
                currentIndex = totalSlides - 1;
            } else if (index >= totalSlides) {
                currentIndex = 0;
            } else {
                currentIndex = index;
            }
            updateCarousel();
        }

        // Button navigation
        if (prevBtn) {
            prevBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                goToSlide(currentIndex - 1);
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                goToSlide(currentIndex + 1);
            });
        }

        // --- Touch Swipe Support ---
        let touchStartX = 0;
        let touchStartY = 0;
        let touchEndX = 0;
        let isDragging = false;
        let hasSwiped = false;

        carousel.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
            touchEndX = touchStartX;
            hasSwiped = false;
        }, { passive: true });

        carousel.addEventListener('touchmove', (e) => {
            touchEndX = e.touches[0].clientX;
        }, { passive: true });

        carousel.addEventListener('touchend', (e) => {
            const diffX = touchEndX - touchStartX;
            const diffY = Math.abs((e.changedTouches[0]?.clientY || touchStartY) - touchStartY);
            
            // Only trigger if horizontal swipe is significant and larger than vertical drift
            if (Math.abs(diffX) > 40 && Math.abs(diffX) > diffY) {
                hasSwiped = true;
                if (diffX < 0) {
                    goToSlide(currentIndex + 1);
                } else {
                    goToSlide(currentIndex - 1);
                }
            }
        });

        // --- Mouse Drag Support ---
        let mouseStartX = 0;
        carousel.addEventListener('mousedown', (e) => {
            if (e.target.closest('.carousel-btn') || e.target.closest('.dot')) return;
            isDragging = true;
            mouseStartX = e.clientX;
            hasSwiped = false;
        });

        window.addEventListener('mouseup', (e) => {
            if (!isDragging) return;
            isDragging = false;
            const diffX = e.clientX - mouseStartX;
            if (Math.abs(diffX) > 45) {
                hasSwiped = true;
                if (diffX < 0) {
                    goToSlide(currentIndex + 1);
                } else {
                    goToSlide(currentIndex - 1);
                }
            }
        });

        // Store active index & helper on element for lightbox integration
        carousel._getActiveIndex = () => currentIndex;
        carousel._wasSwiped = () => hasSwiped;
    });

    // --- 2. Lightbox Zoom Modal with Album Navigation ---
    const modal = document.getElementById('imageModal');
    const modalImage = document.getElementById('modalImage');
    const modalTitle = document.getElementById('modalTitle');
    const modalCounter = document.getElementById('modalCounter');
    const modalPrev = document.getElementById('modalPrev');
    const modalNext = document.getElementById('modalNext');
    const closeModal = document.querySelector('.close-modal');

    let currentAlbum = [];
    let currentAlbumIndex = 0;
    let currentAlbumName = '';

    function openModal(album, startIndex, title) {
        currentAlbum = album;
        currentAlbumIndex = startIndex;
        currentAlbumName = title;
        updateModalView();
        modal.classList.add('show');
        document.body.style.overflow = 'hidden'; // prevent background scrolling
    }

    function updateModalView() {
        if (!currentAlbum.length) return;
        const currentItem = currentAlbum[currentAlbumIndex];
        modalImage.src = currentItem.src;
        modalImage.alt = currentItem.alt || currentAlbumName;
        modalTitle.textContent = currentAlbumName;

        if (currentAlbum.length > 1) {
            modalCounter.textContent = `(${currentAlbumIndex + 1} of ${currentAlbum.length})`;
            modalCounter.style.display = 'inline';
            modalPrev.style.display = 'flex';
            modalNext.style.display = 'flex';
        } else {
            modalCounter.style.display = 'none';
            modalPrev.style.display = 'none';
            modalNext.style.display = 'none';
        }
    }

    function modalGoTo(index) {
        if (index < 0) {
            currentAlbumIndex = currentAlbum.length - 1;
        } else if (index >= currentAlbum.length) {
            currentAlbumIndex = 0;
        } else {
            currentAlbumIndex = index;
        }
        updateModalView();
    }

    function hideModal() {
        modal.classList.remove('show');
        document.body.style.overflow = '';
    }

    modalPrev.addEventListener('click', (e) => {
        e.stopPropagation();
        modalGoTo(currentAlbumIndex - 1);
    });

    modalNext.addEventListener('click', (e) => {
        e.stopPropagation();
        modalGoTo(currentAlbumIndex + 1);
    });

    closeModal.addEventListener('click', hideModal);

    modal.addEventListener('click', (e) => {
        if (e.target === modal || e.target.classList.contains('modal-content-container')) {
            hideModal();
        }
    });

    // Keyboard navigation
    window.addEventListener('keydown', (e) => {
        if (!modal.classList.contains('show')) return;
        if (e.key === 'Escape') {
            hideModal();
        } else if (e.key === 'ArrowLeft') {
            modalGoTo(currentAlbumIndex - 1);
        } else if (e.key === 'ArrowRight') {
            modalGoTo(currentAlbumIndex + 1);
        }
    });

    // Modal touch swipe
    let modalTouchStartX = 0;
    modal.addEventListener('touchstart', (e) => {
        modalTouchStartX = e.touches[0].clientX;
    }, { passive: true });

    modal.addEventListener('touchend', (e) => {
        const diffX = e.changedTouches[0].clientX - modalTouchStartX;
        if (Math.abs(diffX) > 50) {
            if (diffX < 0) {
                modalGoTo(currentAlbumIndex + 1);
            } else {
                modalGoTo(currentAlbumIndex - 1);
            }
        }
    });

    // Attach click listeners to cards for opening modal
    const productCards = document.querySelectorAll('.product-card');

    productCards.forEach(card => {
        const title = card.getAttribute('data-name');
        const carousel = card.querySelector('[data-carousel]');
        const standaloneImg = card.querySelector('.image-wrapper.standalone img');

        if (carousel) {
            const slideImgs = carousel.querySelectorAll('.carousel-slide img');
            const album = Array.from(slideImgs).map(img => ({
                src: img.src,
                alt: img.alt
            }));

            carousel.querySelectorAll('.carousel-slide').forEach((slide, idx) => {
                slide.addEventListener('click', (e) => {
                    if (carousel._wasSwiped && carousel._wasSwiped()) return;
                    openModal(album, idx, title);
                });
            });
        } else if (standaloneImg) {
            standaloneImg.addEventListener('click', () => {
                openModal([{ src: standaloneImg.src, alt: standaloneImg.alt }], 0, title);
            });
        }
    });

    // --- 3. Category Filtering & Search Logic ---
    const filterButtons = document.querySelectorAll('.filter-btn');
    const searchInput = document.getElementById('searchInput');
    const noResultsMsg = document.getElementById('noResults');

    let activeFilter = 'all';
    let currentSearchTerm = '';

    function filterProducts() {
        let visibleCount = 0;

        productCards.forEach(card => {
            const cardCategory = card.getAttribute('data-category');
            const cardName = card.getAttribute('data-name').toLowerCase();
            const cardDesc = (card.querySelector('.product-dimensions')?.textContent || '').toLowerCase();

            const matchesCategory = (activeFilter === 'all' || cardCategory === activeFilter);
            const matchesSearch = (!currentSearchTerm || 
                cardName.includes(currentSearchTerm) || 
                cardCategory.toLowerCase().includes(currentSearchTerm) ||
                cardDesc.includes(currentSearchTerm));

            if (matchesCategory && matchesSearch) {
                card.style.display = 'flex';
                visibleCount++;
            } else {
                card.style.display = 'none';
            }
        });

        noResultsMsg.style.display = visibleCount === 0 ? 'block' : 'none';
    }

    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            filterButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            activeFilter = button.getAttribute('data-filter');
            filterProducts();
        });
    });

    const searchClearBtn = document.getElementById('searchClearBtn');

    searchInput.addEventListener('input', (e) => {
        currentSearchTerm = e.target.value.toLowerCase().trim();
        if (searchClearBtn) {
            searchClearBtn.style.display = currentSearchTerm ? 'block' : 'none';
        }
        filterProducts();
    });

    if (searchClearBtn) {
        searchClearBtn.addEventListener('click', () => {
            searchInput.value = '';
            currentSearchTerm = '';
            searchClearBtn.style.display = 'none';
            filterProducts();
            searchInput.focus();
        });
    }
});