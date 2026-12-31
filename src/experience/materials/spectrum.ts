/** Approved Pride accents: #E65D68 #E9A45B #ECD383 #74C8A5 #78A8E4 #B18AD9 */
export const spectrumGLSL = `vec3 pride(float h){float i=floor(fract(h)*6.);
if(i<1.)return vec3(.902,.365,.408);if(i<2.)return vec3(.914,.643,.357);if(i<3.)return vec3(.925,.827,.514);
if(i<4.)return vec3(.455,.784,.647);if(i<5.)return vec3(.471,.659,.894);return vec3(.694,.541,.851);}`;
