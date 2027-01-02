// Regenerate with: node scripts/build-worked-examples.js
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const examples = require('./worked-example-content');
const {engine, parse} = require('./example-engine');
const root = path.resolve(__dirname, '..');
const {scope} = engine();
const esc = text => String(text).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

function math(text) {
    const group = node => `<mrow><mo>(</mo>${render(node)}<mo>)</mo></mrow>`;
    const negative = node => node.type === 'prod' && node.args[0].type === 'value' && node.args[0].value === '-1';
    const magnitude = node => node.args.length === 2 ? node.args[1] : {type:'prod',args:node.args.slice(1)};
    const product = args => args.map((node,index) => {
        const previous = args[index-1];
        const dot = index && !(node.type === 'value' && /^[a-zA-Z]$/.test(node.value)) && node.type !== 'power' && node.type !== 'sum';
        // Adjacent numbers need a dot; products beside parentheses and variables
        // use ordinary algebraic juxtaposition.
        const needsDot = dot || index && previous?.type === 'value' && /^\d/.test(previous.value) && node.type === 'value' && /^\d/.test(node.value);
        return (needsDot ? '<mo>·</mo>' : '') + (node.type === 'sum' ? group(node) : render(node));
    }).join('');
    function render(node) {
        if (node.type === 'value') return /^[a-zA-Z]$/.test(node.value) ? `<mi>${node.value}</mi>` :
            node.value === '-1' ? '<mrow><mo>−</mo><mn>1</mn></mrow>' : `<mn>${esc(node.value)}</mn>`;
        if (node.type === 'power') return `<msup>${['value','power'].includes(node.args[0].type) ? render(node.args[0]) : group(node.args[0])}<mrow>${node.exponent<0?'<mo>−</mo>':''}<mn>${Math.abs(node.exponent)}</mn></mrow></msup>`;
        if (node.type === 'inv') return `<mfrac><mn>1</mn><mrow>${render(node.args[0])}</mrow></mfrac>`;
        if (node.type === 'sum') return '<mrow>'+node.args.map((child,index) => {
            if (negative(child)) {const part=magnitude(child);return '<mo>−</mo>'+(part.type==='sum'?group(part):render(part));}
            if (child.type === 'value' && child.value === '-1') return '<mo>−</mo><mn>1</mn>';
            return (index?'<mo>+</mo>':'')+render(child);
        }).join('')+'</mrow>';
        if (negative(node)) {const part=magnitude(node);return '<mrow><mo>−</mo>'+(part.type==='sum'?group(part):render(part))+'</mrow>';}
        const denominators = node.args.filter(child=>child.type === 'inv').map(child=>child.args[0]);
        if (denominators.length) {
            const numerators = node.args.filter(child=>child.type !== 'inv');
            return `<mfrac><mrow>${numerators.length?product(numerators):'<mn>1</mn>'}</mrow><mrow>${product(denominators)}</mrow></mfrac>`;
        }
        return '<mrow>'+product(node.args)+'</mrow>';
    }
    const spoken = text.replace(/\*/g,' times ').replace(/\//g,' divided by ').replace(/\^/g,' to the power ');
    return `<math xmlns="http://www.w3.org/1998/Math/MathML" aria-label="${esc(spoken)}"><semantics>${render(parse(text,false))}<annotation encoding="text/plain">${esc(text)}</annotation></semantics></math>`;
}

function write(file,text) { fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,text.replace(/[ \t]+$/gm,'')); }
const stamp = fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<p class="page-last-updated">[\s\S]*?<\/p>/)[0];
for (const [index,example] of examples.entries()) {
    const {id,recording,category,title,source,challenge,idea,domain,watch,helps,conventional,start,end,stages} = example;
    // Check every line of the written solution independently against the source.
    scope.notation.verify(start, recording.origin);
    scope.notation.verify(start, end);
    for (const [expression] of conventional) scope.notation.verify(start,expression);
    assert(scope.notation.verify(recording.destination,end));
    const tour = `../exploded-algebra.html?file=exercises/worked/${id}.json&amp;mode=guided-mode-b`;
    const peers = examples.filter(item=>item.category===category);
    const position = peers.findIndex(item=>item.id===id);
    const previous = peers[position-1], next = peers[position+1];
    const categoryTitle = category==='algebra'?'Algebra from the TSM notes':'Arithmetic tricks';
    const label = `${category==='algebra'?'Algebra':'Arithmetic'} ${position+1} of 10`;
    const page = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)} | Exploded Algebra</title>
  <meta name="description" content="${esc(challenge)}">
  <link rel="stylesheet" href="../last-updated.css?v=20260923-top-right">
  <link rel="stylesheet" href="../worked-examples.css?v=20270101">
  <link rel="stylesheet" href="../embedded-exercises.css?v=20261231-workspace-drag-routing">
</head>
<body class="worked-example">
  ${stamp}
  <main>
    <nav class="breadcrumb" aria-label="Exploded Algebra"><a href="../index.html">Home</a><span aria-hidden="true">/</span><a href="../index.html#${category}-examples">${categoryTitle}</a></nav>
    <header>
      <p class="eyebrow">${label}</p>
      <h1>${esc(title)}</h1>
      <div class="problem-expression">${example.displayProblem?esc(example.displayProblem):math(start)}</div>
      <p class="challenge">${esc(challenge)}</p>
      ${source?`<p class="source">From Jeremy Kastine’s ${esc(source)}. Variables use x, y, and z.</p>`:'<p class="source">An arithmetic example created for this collection.</p>'}
      ${domain?`<p class="domain">${esc(domain)}</p>`:''}
    </header>
    <section aria-labelledby="strategy">
      <h2 id="strategy">The useful move</h2>
      <p>${esc(idea)}</p>
    </section>
    <section class="guided-section" aria-labelledby="guided">
      <h2 id="guided">Try the guided version</h2>
      <p>Follow the green highlights to select a region and use the indicated tool or supplied rewrite. In the guided version, powers are shown as repeated factors; negative signs and inverse groups stay visible.</p>
      <a class="try" href="${tour}">Guided version: ${esc(title)}</a>
      <p class="tour-links"><a data-standalone href="${tour}" target="_blank" rel="noopener">Open the guided version in a full page</a><span aria-hidden="true"> · </span><a href="../exercises/worked/${id}.json" download>Download the exercise JSON</a></p>
      <details class="walkthrough">
        <summary>See the diagram after each move</summary>
        <section class="diagram-viewer" data-example-stages="${id}" aria-label="Worked exploded diagrams">
          <figure>
            <div class="stage-diagram" data-stage-diagram></div>
            <figcaption data-stage-caption></figcaption>
          </figure>
          <div class="stage-controls" hidden>
            <button type="button" data-stage-previous aria-label="Previous diagram">Previous</button>
            <p data-stage-position role="status" aria-live="polite" aria-atomic="true"></p>
            <button type="button" data-stage-next aria-label="Next diagram">Next</button>
          </div>
        </section>
      </details>
    </section>
    <section class="conventional" aria-labelledby="conventional">
      <h2 id="conventional">Solution in conventional notation</h2>
      <div class="solution-start">${math(start)}</div>
      <ol class="solution-steps">
${conventional.map(([expression,explanation])=>`        <li><div class="equation"><span aria-hidden="true">=</span> ${math(expression)}</div><p>${esc(explanation)}</p></li>`).join('\n')}
      </ol>
      ${domain?`<p class="domain">${esc(domain)} This restriction remains after simplification.</p>`:''}
    </section>
    <section class="helps" aria-labelledby="helps">
      <h2 id="helps">What the exploded diagram helps you see</h2>
${helps.map(text=>`      <p>${esc(text)}</p>`).join('\n')}
      <p class="watch"><strong>Keep in mind:</strong> ${esc(watch)}</p>
    </section>
    <nav class="example-navigation" aria-label="More examples">
      ${previous?`<a rel="prev" href="${previous.id}.html">← ${esc(previous.title)}</a>`:`<a href="../index.html#${category}-examples">← All ${category==='algebra'?'algebra examples':'arithmetic tricks'}</a>`}
      ${next?`<a rel="next" href="${next.id}.html">${esc(next.title)} →</a>`:`<a href="../index.html#${category==='algebra'?'arithmetic':'algebra'}-examples">Try the ${category==='algebra'?'arithmetic tricks':'algebra examples'} →</a>`}
    </nav>
  </main>
  <script src="../exploded-algebra-renderer.js?v=20261231-centered-inverse-scales"></script>
  <script src="../compact-workspace.js?v=20261231-tour-a-entry-guidance"></script>
  <script src="../worked-examples.js?v=20270101" defer></script>
  <script src="../embedded-exercises.js?v=20261231-workspace-drag-routing"></script>
</body>
</html>
`;
    write(path.join(root,'examples',`${id}.html`),page);
    write(path.join(root,'exercises','worked',`${id}.json`),JSON.stringify(recording,null,2)+'\n');
    const diagrams = stages.map(stage=>({...stage, tree:JSON.parse(JSON.stringify(scope.textToExpression(stage.expression),
        (key,value)=>['layout','parent'].includes(key)?undefined:value))}));
    // Only expression data is published, never mutable renderer objects.
    function plainTree(node) {return {type:node.type,...(node.type==='value'?{value:node.value}:{args:node.args.map(plainTree)})};}
    write(path.join(root,'examples','stages',`${id}.json`),JSON.stringify(diagrams.map(stage=>({...stage,tree:plainTree(stage.tree)})))+'\n');
}
const indexPath=path.join(root,'index.html');
let indexHtml=fs.readFileSync(indexPath,'utf8');
const collections = ['algebra','arithmetic'].map(category=>`    <section class="example-collection" id="${category}-examples" aria-labelledby="${category}-heading">
      <h2 id="${category}-heading">${category==='algebra'?'10 algebra problems from the TSM notes':'10 arithmetic tricks'}</h2>
      <p>${category==='algebra'?'Distribution, common factors, grouping, trinomial factoring, and negative exponents. Each selection names its source slide.':'Use structure to make a difficult calculation short: convenient factors, cancellation, telescoping fractions, and nested inverses.'} Each example includes a guided tour, a conventional solution, and an explanation of what to notice in the diagram.</p>
      <ol class="example-links">
${examples.filter(example=>example.category===category).map(example=>`        <li><a href="examples/${example.id}.html">${esc(example.title)}</a><div class="example-expression">${example.displayProblem?esc(example.displayProblem):math(example.start)}</div></li>`).join('\n')}
      </ol>
    </section>`).join('\n');
const begin='    <!-- WORKED EXAMPLES START -->', finish='    <!-- WORKED EXAMPLES END -->';
const block=`${begin}\n${collections}\n${finish}`;
if(indexHtml.includes(begin)) indexHtml=indexHtml.slice(0,indexHtml.indexOf(begin))+block+indexHtml.slice(indexHtml.indexOf(finish)+finish.length);
else indexHtml=indexHtml.replace('  </main>',block+'\n  </main>');
if(!indexHtml.includes('worked-examples.css')) indexHtml=indexHtml.replace('</head>','<link rel="stylesheet" href="worked-examples.css?v=20270101">\n</head>');
write(indexPath,indexHtml);
console.log(`Built ${examples.length} example pages, tours, diagram sequences, and index links.`);

module.exports = {math};
