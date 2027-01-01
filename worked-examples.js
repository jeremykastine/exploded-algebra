/* A compact, keyboard-accessible view of the exact expressions in each tour. */
(() => {
    window.ExplodedAlgebraCompact?.installPageScrolling({nativeTouch:true, routeWheel:false});
    for (const viewer of document.querySelectorAll('[data-example-stages]')) {
        const details=viewer.closest('details');
        let loading=false;
        const open=async()=>{
            if (!details.open || loading) return;
            loading=true;
            const caption=viewer.querySelector('[data-stage-caption]');
            try {
                const response=await fetch(`stages/${encodeURIComponent(viewer.dataset.exampleStages)}.json`);
                if (!response.ok) throw new Error('The worked diagrams could not be loaded.');
                const stages=await response.json();
                const previous=viewer.querySelector('[data-stage-previous]'), next=viewer.querySelector('[data-stage-next]');
                const position=viewer.querySelector('[data-stage-position]');
                let index=0;
                const show=()=>{
                    const step=stages[index];
                    ExplodedAlgebraRenderer.renderExpressionInto(viewer.querySelector('[data-stage-diagram]'),step.tree,{
                        role:'img',focusable:false,ariaLabel:`${index===0?'Start':`Move ${index}`}: ${step.caption}`,
                        settings:{textFont:'24px Verdana, Arial, Helvetica, sans-serif',expressionOutline:false,sumGap:14,productGap:14,marginX:14,marginY:14}
                    });
                    caption.textContent=step.caption;
                    position.textContent=index===0?`Start · ${stages.length-1} moves`:`Move ${index} of ${stages.length-1}`;
                    previous.disabled=index===0;
                    next.disabled=index===stages.length-1;
                };
                previous.addEventListener('click',()=>{if(index>0){index--;show();}});
                next.addEventListener('click',()=>{if(index<stages.length-1){index++;show();}});
                viewer.addEventListener('keydown',event=>{
                    if (event.key==='ArrowLeft' && index>0) {event.preventDefault();index--;show();}
                    if (event.key==='ArrowRight' && index<stages.length-1) {event.preventDefault();index++;show();}
                });
                viewer.tabIndex=0;
                viewer.querySelector('.stage-controls').hidden=false;
                show();
                details.removeEventListener('toggle',open);
            } catch(error) {
                caption.textContent=error.message;
                loading=false;
            }
        };
        details.addEventListener('toggle',open);
    }
})();
