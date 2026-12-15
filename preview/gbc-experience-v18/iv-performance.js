
window.IVPerformance = {
  mobile: matchMedia('(pointer:coarse)').matches,
  constrained: (navigator.deviceMemory || 8)<=4 ||
               (navigator.hardwareConcurrency || 8)<=4 ||
               navigator.connection?.saveData === true,

  budget(desktop,mobile,low){
    return this.constrained ? low : this.mobile ? mobile : desktop;
  },

  resolution(w,h){
    return Math.min(
      devicePixelRatio || 1,
      this.mobile ? 1.15 : 1.5,
      Math.sqrt(this.budget(1100000,550000,300000)/(w*h))
    );
  },

  async waitProgram(gl,program){
    const ext=gl.getExtension('KHR_parallel_shader_compile');
    if(ext){
      while(!gl.getProgramParameter(
        program,ext.COMPLETION_STATUS_KHR
      )){
        if(gl.isContextLost())throw Error('Contexto perdido');
        await new Promise(r=>setTimeout(r,16));
      }
    }
    return gl.getProgramParameter(program,gl.LINK_STATUS);
  }
};
