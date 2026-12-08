<script lang="ts">
  export let onExplore: () => void = () => {};
</script>

<section class="intro-screen" aria-labelledby="intro-title">
  <div class="intro-content">
    <p class="eyebrow">Edinburgh, 1582–2026</p>
    <h1 id="intro-title">Women’s medical education in Edinburgh</h1>
    <button class="explore-button" type="button" on:click={onExplore}>
      Start
    </button>
  </div>
  <dl class="intro-credits" aria-label="Credits">
    <div>
      <dt>Visualization / Web Development:</dt>
      <dd>
        Tomas Vancisin
        <span>(EFI, Data-Led Methods and Research Technology)</span>
      </dd>
    </div>
    <div>
      <dt>First English Classes Dataset:</dt>
      <dd>
        Rachel Hosker
        <span>(University Archivist and Research Collections Manager)</span>
      </dd>
      <dd>
        Tomas Vancisin
        <span>(EFI, Data-Led Methods and Research Technology)</span>
      </dd>
    </div>
    <div>
      <dt>Physiology Classes Dataset:</dt>
      <dd>
        Rachel Hosker
        <span>(University Archivist and Research Collections Manager)</span>
      </dd>
      <dd>
        Tomas Vancisin
        <span>(EFI, Data-Led Methods and Research Technology)</span>
      </dd>
    </div>
    <div>
      <dt>Women Doctors / Edinburgh 40 Dataset:</dt>
      <dd>
        Roger Jeffery
        <span>(School of Social and Political Science)</span>
      </dd>
    </div>
    <div>
      <dt>International Medics Dataset:</dt>
      <dd>
        Tess Rodrigues
        <span>(Heritage Collections)</span>
      </dd>
    </div>
    <div>
      <dt>Student Numbers (1836 - 1966) Dataset:</dt>
      <dd>
        John Martin
        <span>(Open University)</span>
      </dd>
    </div>
  </dl>
</section>

<style>
  .intro-screen {
    position: fixed;
    z-index: 20;
    inset: 0;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: end;
    gap: 2rem;
    padding: clamp(1rem, 4vw, 2.5rem);
    background: black;
    color: #fff;
    pointer-events: none;
    
  }

  .intro-content {
    pointer-events: auto;
    max-width: min(100%, 42rem);
  }


/* also, for the equal gaps inside the cards, the gaps between images and text inside the card should be smaller than the padding around the card. not much smaller but smaller. right now the padding is smaller than the gaps.and in general, the gaps and padding could be smaller.  */

  .intro-credits {
    width: min(100%, 28rem);
    justify-self: end;
    margin: 0;
    font-size: 14px;
    line-height: 1;
    text-align: right;
    color: rgb(168, 168, 168);
    pointer-events: auto;
        letter-spacing: -0.05em;

  }

  .intro-credits > div + div {
    margin-top: 0.75rem;
  }

  .intro-credits dt {
    font-weight: 700;
  }

  .intro-credits dd {
    margin: 0.15rem 0 0;
    color: #c7cdd4;
  }

  .intro-credits dd + dd {
    margin-top: 0.4rem;
  }

  .intro-credits dd span {
    display: block;
  }

  .eyebrow {
    margin: 0 0 0.7rem;
    color: #fff;
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
  }

  h1 {
    max-width: 10ch;
    margin: 0;
    font-size: clamp(2rem, 8vw, 5rem);
    font-weight: 650;
    line-height: 0.9;
    letter-spacing: -0.02em;
  }

  .explore-button {
    min-height: 2.75rem;
    margin-top: 1.5rem;
    padding: 0.65rem 1.1rem;
    border: 0;
    border-radius: 0.2rem;
    background: #495563;
    color: #fff;
    font-weight: 700;
    line-height: 1.2;
    cursor: pointer;
  }

  .explore-button:hover {
    filter: brightness(1.14);
  }

  .explore-button:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 4px;
  }

  @media (max-width: 48rem) {
    .intro-screen {
      grid-template-columns: minmax(0, 1fr);
      align-content: safe end;
      overflow-y: auto;
      pointer-events: auto;
    }

  }
</style>
