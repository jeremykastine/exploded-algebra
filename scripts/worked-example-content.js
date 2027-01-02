// The TSM selections are transcribed from the named lecture-note PDF slides.
// Arithmetic examples and the explanations below were authored for this set.
const {route} = require('./example-engine');
const examples = [];
function add(meta, build) {
    const r = route(meta.start);
    build(r);
    examples.push({...meta, ...r.finish(meta.title, meta.end)});
}

add({id:'distribute-negative',category:'algebra',title:'Distribute a negative, then collect',
    source:'TSM Topic B5, slide 6, upper right problem',start:'-3*(5*y-6)+2*(4*y+8)',end:'-7*y+34',
    challenge:'Simplify the expression to one variable term and one constant. The negative multiplier must reach both terms in its group.',
    idea:'Distribute within each product, then bring the two y terms together. Their common y factor turns collecting like terms into a small calculation on the coefficients.',
    conventional:[['-15*y+18+8*y+16','Distribute −3 and 2. The product (−3)(−6) is positive 18.'],['(-15+8)*y+(18+16)','Group the variable terms and the constants.'],['-7*y+34','Add the coefficients and add the constants.']],
    helps:['The negative-one factor sits on the entire first group. Distribution shows it reaching both branches, so the positive 18 has a visible source.','After the y terms sit together, factoring merges their two y factors into one. Only the coefficient sum changes; the variable does not disappear.'],
    watch:'A negative outside a sum changes every term in that sum, not just the first.'}, r=>{
    r.tool('-3*(5*y-6)','distributeLeftToRight','Distribute the negative multiplier to both terms')
     .rewrite('-3*5','-15','Multiply the first pair of coefficients')
     .rewrite('-3*-6','18','Two negatives give positive eighteen')
     .tool('2*(4*y+8)','distributeLeftToRight','Distribute two through the second sum')
     .rewrite('2*4','8','Multiply two and four').rewrite('2*8','16','Multiply two and eight')
     .tool('18+8*y','swap','Place the two y terms next to each other')
     .tool('-15*y+8*y','factorRight','Merge the common y factor')
     .rewrite('-15+8','-7','Add the signed coefficients').rewrite('18+16','34','Add the constants');
});

add({id:'binomial-times-trinomial',category:'algebra',title:'A binomial meets a trinomial',
    source:'TSM Topic B6, slide 4, left problem',start:'(8*x+1)*(9*x^2+3*x+1)',end:'72*x^3+33*x^2+11*x+1',
    challenge:'Expand the product and combine like terms. Keep track of all six pairings, including the terms coming from the factor 1.',
    idea:'Distribute one whole factor first, then distribute within each resulting product. Finally combine the two squared terms and the two linear terms.',
    conventional:[['8*x*(9*x^2+3*x+1)+(9*x^2+3*x+1)','Distribute the first factor.'],['72*x^3+24*x^2+8*x+9*x^2+3*x+1','Multiply each of the six pairs.'],['72*x^3+(24+9)*x^2+(8+3)*x+1','Collect terms with the same variable factors.'],['72*x^3+33*x^2+11*x+1','Finish the two coefficient sums.']],
    helps:['The first distribution makes two copies of the entire trinomial. The next distribution shows exactly where the three contributions from 8x come from.','Repeated x factors show why x times x² has three copies of x. Factoring the squared terms combines their coefficients while keeping both x factors.'],
    watch:'Only terms with exactly the same variable factors combine. A cubic term cannot join a squared term.'}, r=>{
    r.tool('(8*x+1)*(9*x^2+3*x+1)','distributeRightToLeft','Give each term of the binomial a copy of the trinomial')
     .tool('8*x*(9*x^2+3*x+1)','distributeLeftToRight','Distribute eight x to all three terms')
     .rewrite('8*x*9*x^2','72*x^3','Multiply coefficients and count the three x factors')
     .rewrite('8*x*3*x','24*x^2','Multiply coefficients and keep the two x factors')
     .tool('8*x*1','eliminateIdentities','Remove multiplication by one')
     .tool('1*(9*x^2+3*x+1)','eliminateIdentities','The other copy is multiplied by one')
     .tool('8*x+9*x^2','swap','Bring the squared terms together')
     .tool('24*x^2+9*x^2','factorRight','Merge the common pair of x factors')
     .rewrite('24+9','33','Add the squared-term coefficients')
     .tool('8*x+3*x','factorRight','Merge the common x factor')
     .rewrite('8+3','11','Add the linear coefficients');
});

add({id:'greatest-common-factor',category:'algebra',title:'One shared factor in three terms',
    source:'TSM Topic B7, slide 9, upper problem',start:'45*x^3-36*x^2+9*x',end:'9*x*(5*x^2-4*x+1)',
    challenge:'Factor out the greatest common factor from all three terms. Explain why the final term leaves a 1 inside the parentheses.',
    idea:'Expose 9x at the left of every term. The shared factors can then merge into one copy outside the sum.',
    conventional:[['9*x*(5*x^2)+9*x*(-4*x)+9*x*1','Each term contains 9x.'],['9*x*(5*x^2-4*x+1)','Factor the common product from all three terms.']],
    helps:['Writing the same product at the start of all three rows makes the common factor concrete. Factoring gathers those copies into one shared branch.','The third row becomes 9x times 1 before factoring. That visible 1 explains the constant term left inside the parentheses.'],
    watch:'The last term is not erased when it is entirely the common factor. Dividing 9x by 9x leaves 1 in the factorization.'}, r=>{
    r.rewrite('45','9*5','Expose nine in the first coefficient')
     .tool('5*x','swap','Put an x beside the first nine')
     .rewrite('-36','9*-4','Expose nine in the negative coefficient')
     .tool('-4*x','swap','Put an x beside the second nine')
     .tool('9*x','insertIdentityMultiplyByOneRight','Make an explicit remaining factor of one',2)
     .tool('9*x*5*x^2+9*x*-4*x+9*x*1','factorLeft','Merge the shared nine x from all three terms');
});

add({id:'group-a-cubic',category:'algebra',title:'A cubic hides a repeated binomial',
    source:'TSM Topic B8, slide 2, left problem',start:'x^3+9*x^2+3*x+27',end:'(x^2+3)*(x+9)',
    challenge:'Factor the four-term polynomial by grouping. Turn a cubic sum into two factors without solving an equation.',
    idea:'The first pair contains x² and the second pair contains 3. Factoring those separately reveals the same binomial, x + 9.',
    conventional:[['x^2*(x+9)+3*(x+9)','Factor x² from the first pair and 3 from the second.'],['(x^2+3)*(x+9)','Factor out the repeated binomial as a whole.']],
    helps:['Each preliminary factorization turns two rows into one product. Their identical x + 9 branches then line up as matching whole pieces.','The final factoring animation merges the whole binomial at once, showing why a multi-term expression can be a common factor.'],
    watch:'Factor the complete binomial x + 9. Its two terms stay together.'}, r=>{
    r.rewrite('9*x^2','x^2*9','Align the squared factors in the first pair')
     .tool('x^3+x^2*9','factorLeft','Factor the common pair of x factors')
     .rewrite('27','3*9','Expose a factor of three')
     .tool('3*x+3*9','factorLeft','Factor three from the second pair')
     .tool('x^2*(x+9)+3*(x+9)','factorRight','Merge the two copies of the whole binomial');
});

add({id:'reorder-before-grouping',category:'algebra',title:'Reorder first; the factors appear',
    source:'TSM Topic B8, slide 4, left problem',start:'4+9*x*y-18*y-2*x',end:'(x-2)*(9*y-2)',
    challenge:'Factor the expression completely. Its original term order hides the most useful pairing.',
    idea:'Bring 9xy and −18y together, and pair −2x with 4. Both groups will contain x − 2.',
    conventional:[['9*x*y-18*y-2*x+4','Reorder the four terms.'],['9*y*(x-2)-2*(x-2)','Factor 9y from the first pair and −2 from the second.'],['(x-2)*(9*y-2)','Merge the common binomial.']],
    helps:['Commuting moves whole signed terms. The negative factors travel with their terms while the surrounding expression stays intact.','Once the two groups contain identical x − 2 branches, factoring treats those branches as one common object.'],
    watch:'The second grouping uses −2(x − 2), which contributes positive 4.'}, r=>{
    r.tool('4+9*x*y','swap','Move the first product above four')
     .tool('4-18*y','swap','Put the y terms together')
     .tool('4-2*x','swap','Put the remaining terms in a useful order')
     .tool('x*y','swap','Align the common y factor')
     .rewrite('-18*y','9*y*-2','Expose nine y in the negative term')
     .tool('9*y*x+9*y*-2','factorLeft','Factor nine y from the first pair')
     .rewrite('4','-2*-2','Write four as a product of two negative twos')
     .tool('-2*x+-2*-2','factorLeft','Factor negative two from the second pair')
     .tool('9*y*(x-2)-2*(x-2)','factorRight','Merge the repeated x minus two')
     .tool('(9*y-2)*(x-2)','swap','Write the factors in the stated final order');
});

add({id:'split-a-middle-term',category:'algebra',title:'Split one coefficient to reveal factors',
    source:'TSM Topic B9, slide 4, left problem',start:'x^2+2*x-63',end:'(x+9)*(x-7)',
    challenge:'Factor the trinomial. Find two integers whose product is −63 and whose sum is 2.',
    idea:'Use 9 and −7. Splitting 2x into 9x − 7x makes two groups with the common factor x + 9.',
    conventional:[['x^2+9*x-7*x-63','The numbers 9 and −7 multiply to −63 and add to 2.'],['x*(x+9)-7*(x+9)','Factor each pair.'],['(x+9)*(x-7)','Factor the repeated binomial.']],
    helps:['The rewrite changes the coefficient 2 into the sum 9 − 7. Distributing that coefficient produces the two middle terms without changing their combined value.','The common x + 9 branch becomes visible only after grouping. Its final merge gives a structural reason for the two factors.'],
    watch:'The two chosen numbers must satisfy both conditions: their sum is 2 and their product is −63.'}, r=>{
    r.rewrite('2','9-7','Split two into nine minus seven')
     .tool('(9-7)*x','distributeRightToLeft','Split the middle term')
     .tool('9*x','swap','Align x in the first two terms')
     .tool('x^2+x*9','factorLeft','Factor x from the first pair')
     .rewrite('-63','-7*9','Expose negative seven in the constant')
     .tool('-7*x+-7*9','factorLeft','Factor negative seven from the second pair')
     .tool('x*(x+9)-7*(x+9)','factorRight','Merge the repeated x plus nine')
     .tool('(x-7)*(x+9)','swap','Put the factors in the stated order');
});

add({id:'two-variable-trinomial',category:'algebra',title:'Factor a trinomial with two variables',
    source:'TSM Topic B9, slide 8',start:'x^2+4*x*y-21*y^2',end:'(x+7*y)*(x-3*y)',
    challenge:'Factor the trinomial while keeping the y factors attached to the split middle terms.',
    idea:'Since 7 + (−3) = 4 and 7(−3) = −21, split 4xy into 7xy − 3xy. Both pairs then contain x + 7y.',
    conventional:[['x^2+7*x*y-3*x*y-21*y^2','Split the middle coefficient into 7 − 3.'],['x*(x+7*y)-3*y*(x+7*y)','Factor x from the first pair and −3y from the second.'],['(x+7*y)*(x-3*y)','Factor the complete repeated binomial.']],
    helps:['Each middle term contains both x and y, and both variable factors remain visible while the coefficient splits.','The two copies of x + 7y have the same entire branch structure. Factoring them together preserves the y factors in both final binomials.'],
    watch:'The constant with respect to x is −21y², so the numbers paired with x are 7y and −3y.'}, r=>{
    r.rewrite('4','7-3','Split four into seven minus three')
     .tool('(7-3)*x*y','distributeRightToLeft','Create the two middle terms')
     .tool('7*x','swap','Align the leading x factor')
     .tool('x^2+x*7*y','factorLeft','Factor x from the first pair')
     .tool('x*y','swap','Move y beside negative three')
     .rewrite('-21*y^2','-3*y*7*y','Expose the same negative three y factor')
     .tool('-3*y*x+-3*y*7*y','factorLeft','Factor negative three y from the second pair')
     .tool('x*(x+7*y)-3*y*(x+7*y)','factorRight','Merge the repeated binomial')
     .tool('(x-3*y)*(x+7*y)','swap','Put the factors in the stated order');
});

add({id:'nonmonic-trinomial',category:'algebra',title:'A leading coefficient changes the split',
    source:'TSM Topic B10, slide 4, left problem',start:'6*x^2+35*x-6',end:'(6*x-1)*(x+6)',
    challenge:'Factor the trinomial with leading coefficient 6. Find a split of 35 that makes grouping work.',
    idea:'The product of the leading and constant coefficients is −36. Use 36 and −1 to split 35x into 36x − x.',
    conventional:[['6*x^2+36*x-x-6','Use 36 + (−1) = 35 and 36(−1) = −36.'],['6*x*(x+6)-(x+6)','Factor 6x from the first pair and −1 from the second.'],['(6*x-1)*(x+6)','Factor the repeated binomial.']],
    helps:['Splitting 35 makes the useful 36 visible beside the leading coefficient 6. The next grouping produces two copies of x + 6.','The coefficient −1 is an actual factor in the second group, so its role in both the subtraction and the final factor 6x − 1 stays explicit.'],
    watch:'For a leading coefficient other than 1, the split numbers multiply to the leading coefficient times the constant term, here 6(−6) = −36.'}, r=>{
    r.rewrite('35','36-1','Split thirty-five into thirty-six minus one')
     .tool('(36-1)*x','distributeRightToLeft','Split the middle term')
     .rewrite('36*x','6*x*6','Expose six x in the middle term')
     .tool('6*x^2+6*x*6','factorLeft','Factor six x from the first pair')
     .tool('-x-6','factorLeft','Factor negative one from the second pair')
     .tool('6*x*(x+6)-(x+6)','factorRight','Merge the repeated x plus six');
});

add({id:'factor-completely',category:'algebra',title:'The common factor is only the first step',
    source:'TSM Topic B10, slide 6, upper problem',start:'8*x^2-30*x+18',end:'2*(4*x-3)*(x-3)',
    challenge:'Factor completely. After removing the common factor 2, keep going until the quadratic is a product of linear factors.',
    idea:'Factor out 2, then split −15x into −12x − 3x. The two groups share x − 3.',
    conventional:[['2*(4*x^2-15*x+9)','First remove the greatest common factor 2.'],['2*(4*x^2-12*x-3*x+9)','The split numbers −12 and −3 add to −15 and multiply to 36.'],['2*(4*x*(x-3)-3*(x-3))','Factor within the parentheses.'],['2*(4*x-3)*(x-3)','Factor the repeated binomial.']],
    helps:['The outer 2 remains separate while all later work happens inside its sum. This makes the scope of each change visible.','A second round of factoring merges the two x − 3 branches, so the diagram shows the difference between finding a common factor and finishing the factorization.'],
    watch:'2(4x² − 15x + 9) is equivalent, but it is not yet factored completely.'}, r=>{
    r.rewrite('8','2*4','Expose the common two in eight')
     .rewrite('-30','2*-15','Expose the common two in negative thirty')
     .rewrite('18','2*9','Expose the common two in eighteen')
     .tool('2*4*x^2+2*-15*x+2*9','factorLeft','Factor two from all three terms')
     .rewrite('-15','-12-3','Split negative fifteen into negative twelve minus three')
     .tool('(-12-3)*x','distributeRightToLeft','Create two middle terms inside the sum')
     .rewrite('-12*x','4*x*-3','Expose four x in the first pair')
     .tool('4*x^2+4*x*-3','factorLeft','Factor four x')
     .rewrite('9','-3*-3','Expose negative three in the last term')
     .tool('-3*x+-3*-3','factorLeft','Factor negative three')
     .tool('4*x*(x-3)-3*(x-3)','factorRight','Merge the repeated x minus three');
});

add({id:'negative-powers',category:'algebra',title:'A quotient of negative powers becomes linear',
    source:'TSM Topic B11, slide 10, upper problem',start:'(2*x)^-2/(5*x)^-3',end:'125*x/4',domain:'Assume x ≠ 0 throughout, as in the lecture notes.',
    challenge:'Use positive exponents only. Simplify the nested reciprocals before multiplying out the powers.',
    idea:'The denominator is itself a reciprocal. Removing the double reciprocal leaves (5x)³ divided by (2x)², so two copies of x cancel and one remains.',
    conventional:[['(5*x)^3/(2*x)^2','Dividing by (5x)⁻³ multiplies by (5x)³.'],['125*x^3/(4*x^2)','Evaluate the numeric powers.'],['125*x/4','Cancel x². The original restriction x ≠ 0 still applies.']],
    helps:['Negative powers appear as inverse groups. The denominator contributes a second inverse layer, which can be removed before any expansion.','The expanded groups expose three numerator x factors and two denominator x factors. Their cancellations leave exactly one x, with the numeric denominator 4 untouched.'],
    watch:'The simplified formula is defined at zero, but the original expression is not. Keep x ≠ 0.'}, r=>{
    r.tool('1/((5*x)^-3)','eliminateDoubleInverse','Remove the double inverse contributed by the denominator')
     .rewrite('5*x*5*x*5*x','125*x^3','Collect the three factors of five')
     .rewrite('2*x*2*x','4*x^2','Collect the two factors of two inside the inverse')
     .tool('1/(4*x^2)','distributeInverseOverProduct','Separate the inverse of the numeric and variable factors')
     .commute('(1/x)*(1/x)*125*x^3',[3,0,4,1,2,5],'Place each of two x factors beside its inverse')
     .rewrite('x/x','1','Replace the first x times its inverse with one')
     .tool('1*x/x*125*x','eliminateIdentities','Remove the identity factor')
     .rewrite('x/x','1','Replace the second x times its inverse with one')
     .tool('1*125*x','eliminateIdentities','Remove the second identity factor')
     .rewrite('1/4*125*x','125*x/4','Put the remaining inverse after the numerator');
});

add({id:'make-a-thousand',category:'arithmetic',title:'Two awkward products make one easy product',
    start:'998*37+2*37',end:'37000',challenge:'Evaluate without calculating 998 × 37 first.',
    idea:'Both terms have a factor of 37. Combine 998 and 2 before doing the multiplication.',
    conventional:[['(998+2)*37','Factor out 37.'],['1000*37','The two coefficients make 1,000.'],['37000','Multiplication by 1,000 completes the calculation.']],
    helps:['The two copies of 37 occupy the same position in their product rows. Factoring merges them into one copy.','The difficult product becomes a sum of 998 and 2 next to one factor of 37. The easy arithmetic appears before either original product is evaluated.'],
    watch:'The shared factor is multiplied by the sum of the other factors.'}, r=>{
    r.tool('998*37+2*37','factorRight','Merge the common factor thirty-seven')
     .rewrite('998+2','1000','Make one thousand first').rewrite('1000*37','37000','Multiply by one thousand');
});

add({id:'nearby-factors',category:'arithmetic',title:'Multiply two numbers around fifty',
    start:'48*52',end:'2496',challenge:'Find 48 × 52 by using the equal distances from 50.',
    idea:'Write the product as (50 − 2)(50 + 2). The two middle products cancel, leaving 50² − 2².',
    conventional:[['(50-2)*(50+2)','Use fifty as the shared center.'],['50^2+50*2-2*50-2^2','Distribute both factors.'],['2500-4','The two middle products are opposites.'],['2496','Subtract four.']],
    helps:['Distribution creates all four products. Commuting one middle product aligns it with the negative copy of the other.','Canceling the two opposite branches removes the middle of the calculation before the remaining products are evaluated.'],
    watch:'This shortcut uses equal offsets on opposite sides of the same center.'}, r=>{
    r.rewrite('48','50-2','Write forty-eight as fifty minus two').rewrite('52','50+2','Write fifty-two as fifty plus two')
     .tool('(50-2)*(50+2)','distributeRightToLeft','Give each term a copy of the second factor')
     .tool('50*(50+2)','distributeLeftToRight','Distribute fifty')
     .tool('-2*(50+2)','distributeLeftToRight','Distribute negative two')
     .tool('2*50','swap','Match the order of the middle product')
     .rewrite('50*2-50*2','0','Rewrite the opposite middle products as zero')
     .tool('50*50+0-2*2','eliminateIdentities','Remove the zero left by cancellation')
     .rewrite('50*50','2500','Square fifty').rewrite('-2*2','-4','Square the offset with its negative sign')
     .rewrite('2500-4','2496','Subtract four');
});

add({id:'pair-factors',category:'arithmetic',title:'Split thirty-two to make two powers of ten',
    start:'25*32*125',end:'100000',challenge:'Evaluate the product by pairing compatible factors.',
    idea:'Split 32 into 4 × 8. Then 25 × 4 is 100 and 8 × 125 is 1,000.',
    conventional:[['25*4*8*125','Split thirty-two.'],['(25*4)*(8*125)','Choose the two useful pairings.'],['100*1000','Both pairings make powers of ten.'],['100000','Multiply.']],
    helps:['Splitting the middle factor makes four factors in one horizontal product. The useful pairs are visible as adjacent pieces.','Each pair can be replaced independently; changing one pair leaves the other pair intact.'],
    watch:'The split must preserve the product: 4 × 8 is 32.'}, r=>{
    r.rewrite('32','4*8','Split thirty-two into four times eight')
     .rewrite('25*4','100','Pair twenty-five with four')
     .rewrite('8*125','1000','Pair eight with one hundred twenty-five')
     .rewrite('100*1000','100000','Multiply the two powers of ten');
});

add({id:'cross-cancel',category:'arithmetic',title:'Two fractions whose product is one',
    start:'(84/198)*(33/14)',end:'1',challenge:'Simplify the product without multiplying the two numerators or the two denominators.',
    idea:'Use 84 = 6 × 14 and 198 = 6 × 33. Every numerator factor has an equal factor inside a denominator.',
    conventional:[['((6*14)/(6*33))*(33/14)','Factor the larger numbers.'],['(6*14*33)/(6*33*14)','View all numerator and denominator factors together.'],['1','Cancel equal nonzero factors.']],
    helps:['Division appears as inverse factors inside one product. Separating the inverse of 6 × 33 exposes the factors that can cancel.','Cancellation operates on whole equal factors, even when they began in different fractions. There is no need to multiply 84 by 33.'],
    watch:'These cancellations work across multiplication. They would not be valid across a sum of fractions.'}, r=>{
    r.rewrite('84','6*14','Expose six times fourteen').rewrite('198','6*33','Expose six times thirty-three')
     .tool('1/(6*33)','distributeInverseOverProduct','Separate the two inverse factors')
     .commute('6*14/6/33*33/14',[0,2,3,4,1,5],'Place the three matching inverse pairs together')
     .rewrite('6/6','1','Rewrite six times its inverse as one')
     .tool('1*(1/33)*33*14/14','eliminateIdentities','Remove the first identity factor')
     .rewrite('1/33*33','1','Rewrite thirty-three times its inverse as one')
     .tool('1*14/14','eliminateIdentities','Remove the next identity factor')
     .rewrite('14/14','1','Rewrite the final matching pair as one');
});

add({id:'telescoping-sum',category:'arithmetic',title:'Five fractions collapse to two endpoints',
    start:'1/2+1/6+1/12+1/20+1/30',end:'5/6',challenge:'Add the five fractions without finding a common denominator for all of them.',
    idea:'Each denominator is n(n + 1), and 1/[n(n + 1)] = 1/n − 1/(n + 1). All the intermediate fractions cancel.',
    conventional:[['(1-1/2)+(1/2-1/3)+(1/3-1/4)+(1/4-1/5)+(1/5-1/6)','Rewrite each fraction as a difference of consecutive reciprocals.'],['1-1/6','The four interior reciprocal pairs cancel.'],['5/6','Only the endpoints remain.']],
    helps:['The five small rewrites produce a vertical sum whose adjacent interior branches are exact opposites. Canceling them reveals the endpoints.','No large denominator is introduced. The diagram shows which complete fraction disappears with which negative fraction.'],
    watch:'The identity depends on consecutive factors: (n + 1 − n)/[n(n + 1)] = 1/[n(n + 1)].'}, r=>{
    r.rewrite('1/2','1-1/2','Write the first fraction as one minus one half')
     .rewrite('1/6','1/2-1/3','Split one sixth into consecutive reciprocals')
     .rewrite('1/12','1/3-1/4','Split one twelfth')
     .rewrite('1/20','1/4-1/5','Split one twentieth')
     .rewrite('1/30','1/5-1/6','Split one thirtieth')
     .rewrite('-1/2+1/2','0','Rewrite the opposite halves as zero')
     .rewrite('-1/3+1/3','0','Rewrite the opposite thirds as zero')
     .rewrite('-1/4+1/4','0','Rewrite the opposite fourths as zero')
     .rewrite('-1/5+1/5','0','Rewrite the opposite fifths as zero')
     .tool('1+0+0+0+0-1/6','eliminateIdentities','Remove the four zeros')
     .rewrite('1-1/6','5/6','Subtract the remaining endpoint fraction');
});

add({id:'telescoping-product',category:'arithmetic',title:'A product that cancels along a chain',
    start:'(1+1/2)*(1+1/3)*(1+1/4)*(1+1/5)',end:'3',
    challenge:'Evaluate the product without multiplying out sixteen terms.',
    idea:'Each factor is (n + 1)/n. The numerator of one factor matches the denominator of the next.',
    conventional:[['(3/2)*(4/3)*(5/4)*(6/5)','Evaluate each sum as one fraction.'],['6/2','Cancel the intermediate factors 3, 4, and 5.'],['3','Reduce the two endpoints.']],
    helps:['The four vertical sums become fractions inside one horizontal product. This change in structure exposes cancellation instead of inviting expansion.','The inverse factors identify each denominator precisely. Three cancellations leave only the endpoint numerator 6 and denominator 2.'],
    watch:'Adding 1 to 1/n gives (n + 1)/n, not 2/n.'}, r=>{
    r.rewrite('1+1/2','3/2','Combine the first small sum').rewrite('1+1/3','4/3','Combine the second small sum')
     .rewrite('1+1/4','5/4','Combine the third small sum').rewrite('1+1/5','6/5','Combine the last small sum')
     .commute('3/2*4/3*5/4*6/5',[0,3,2,5,4,7,6,1],'Place the matching threes, fours, and fives together')
     .rewrite('3/3','1','Rewrite the matching threes as one')
     .rewrite('4/4','1','Rewrite the matching fours as one')
     .rewrite('5/5','1','Rewrite the matching fives as one')
     .tool('1*1*1*6/2','eliminateIdentities','Remove the three identity factors')
     .rewrite('6/2','3','Evaluate the two endpoints');
});

add({id:'percent-as-a-fraction',category:'arithmetic',title:'An awkward percent is an easy fraction',
    start:'125/1000*864',end:'108',displayProblem:'12.5% of 864',
    challenge:'Find 12.5% of 864 mentally. The tour starts with the equivalent product (125/1000) × 864.',
    idea:'12.5% is 0.125, or 1/8. The calculation is simply one eighth of 864.',
    conventional:[['125/1000*864','Convert 12.5% to the fraction 125/1000.'],['1/8*864','Reduce the percentage to one eighth.'],['1/8*(8*108)','Split 864 into eight equal groups.'],['108','Take one of those groups.']],
    helps:['The percentage conversion becomes an inverse factor of 8. It can be matched directly with an exposed factor of 8 in 864.','The cancellation removes the scaling factor and leaves 108 as a complete remaining piece.'],
    watch:'Percent means divide by 100: 12.5% = 0.125, not 12.5.'}, r=>{
    r.rewrite('125/1000','1/8','Reduce the percentage to one eighth')
     .rewrite('864','8*108','Write the quantity as eight equal groups')
     .rewrite('1/8*8','1','Rewrite eight times its inverse as one')
     .tool('1*108','eliminateIdentities','One group of one hundred eight remains');
});

add({id:'nested-reciprocals',category:'arithmetic',title:'Unwind a nested reciprocal',
    start:'1/(1+1/(1+1/2))',end:'3/5',
    challenge:'Simplify the nested fraction from the inside outward, keeping track of which sum each inverse covers.',
    idea:'The innermost sum is 3/2. Its reciprocal is 2/3, so the next sum is 5/3 and the final reciprocal is 3/5.',
    conventional:[['1/(1+1/(3/2))','Evaluate the innermost sum.'],['1/(1+2/3)','Invert three halves.'],['1/(5/3)','Add one and two thirds.'],['3/5','Invert five thirds.']],
    helps:['The nested inverse groups show the scope of every reciprocal. A rewrite acts on the innermost sum while the outer groups remain in place.','Separating the inverse of a product exposes a double inverse. Removing it explains the numerator–denominator flip instead of treating it as a memorized gesture.'],
    watch:'An inverse applies to its entire enclosed sum. It cannot be distributed over addition.'}, r=>{
    r.rewrite('1+1/2','3/2','Evaluate the innermost sum')
     .tool('1/(3/2)','distributeInverseOverProduct','Separate the inverse of the inner product')
     .tool('1/(1/2)','eliminateDoubleInverse','Remove the inner double inverse')
     .tool('1/3*2','swap','Write the fraction as two thirds')
     .rewrite('1+2/3','5/3','Evaluate the remaining sum')
     .tool('1/(5/3)','distributeInverseOverProduct','Separate the final inverse of a product')
     .tool('1/(1/3)','eliminateDoubleInverse','Remove the final double inverse')
     .tool('1/5*3','swap','Write the result as three fifths');
});

add({id:'one-common-inverse',category:'arithmetic',title:'Three fractions share one inverse',
    start:'5/12+7/18-11/36',end:'1/2',challenge:'Simplify the sum. Use a common denominator that exposes one shared inverse factor.',
    idea:'Use 36. The numerator becomes 15 + 14 − 11 = 18, exactly half of the denominator.',
    conventional:[['15/36+14/36-11/36','Rewrite each term with denominator 36.'],['(15+14-11)/36','Factor out the common reciprocal 1/36.'],['18/36','Calculate the signed numerator.'],['1/2','Reduce.']],
    helps:['Equivalent-fraction rewrites align all three inverse-36 factors. Factoring then turns three denominator groups into one shared inverse.','Only the numerator sum changes during the arithmetic. The denominator remains one stable branch until the last reduction.'],
    watch:'The denominator is shared, so add the numerators and keep 36.'}, r=>{
    r.rewrite('1/12','3/36','Use three copies of one thirty-sixth')
     .rewrite('1/18','2/36','Use two copies of one thirty-sixth')
     .rewrite('5*3','15','Evaluate the first numerator').rewrite('7*2','14','Evaluate the second numerator')
     .tool('15/36+14/36-11/36','factorRight','Merge the shared inverse of thirty-six')
     .rewrite('15+14-11','18','Evaluate the signed numerator sum')
     .rewrite('18/36','1/2','Reduce eighteen thirty-sixths');
});

add({id:'cancel-large-products',category:'arithmetic',title:'Cancel the large rectangle',
    start:'314*159-313*160',end:'-154',challenge:'Evaluate the difference without calculating either five-digit product.',
    idea:'Write 314 as 313 + 1 and 160 as 159 + 1. Both products contain the same large piece, 313 × 159, which cancels.',
    conventional:[['(313+1)*159-313*(159+1)','Expose the common nearby factors.'],['313*159+159-313*159-313','Distribute.'],['159-313','Cancel the shared large product.'],['-154','Subtract the small leftovers.']],
    helps:['Each distribution exposes the common product as a whole branch. The negative sign stays attached when it is copied through the second sum.','Canceling that large pair leaves only 159 and −313. The diagram makes clear why neither original multiplication needs to be completed.'],
    watch:'The second entire product is subtracted, so both pieces produced from it are negative.'}, r=>{
    r.rewrite('314','313+1','Expose one extra copy of one hundred fifty-nine')
     .rewrite('160','159+1','Expose the neighboring factor')
     .tool('(313+1)*159','distributeRightToLeft','Distribute the first sum')
     .tool('1*159','eliminateIdentities','Remove multiplication by one')
     .tool('-313*(159+1)','distributeLeftToRight','Distribute the negative product to both terms')
     .tool('-313*1','eliminateIdentities','Remove the last multiplication by one')
     .tool('313*159+159','swap','Place the two opposite large products together')
     .rewrite('313*159-313*159','0','Rewrite the opposite large products as zero')
     .tool('159+0-313','eliminateIdentities','Remove zero')
     .rewrite('159-313','-154','Calculate the small difference');
});

module.exports = examples;
