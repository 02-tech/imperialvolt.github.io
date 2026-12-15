/* Imperial Volt Audio Engine v0.1
   Sintese original - sem dependencias externas */

(()=>{
    let ctx, master, enabled=false;
    let mode='waiting', next=0, chord=0;
    const voices=new Set();

    const chords=[
        [130.81,164.81,196,261.63],
        [110,130.81,164.81,261.63],
        [87.31,130.81,174.61,220],
        [98,146.83,196,246.94]
    ];

    function unlock(){
        const Audio=window.AudioContext ||
                    window.webkitAudioContext;

        if(!Audio)return;

        if(!ctx){
            ctx=new Audio();
            master=ctx.createGain();
            master.gain.value=.48;

            const limiter=ctx.createDynamicsCompressor();
            master.connect(limiter);
            limiter.connect(ctx.destination);
        }

        ctx.resume().catch(()=>{});
    }

    function stop(){
        for(const voice of voices){
            try{voice.stop()}catch{}
        }
        voices.clear();
    }

    function tone(freq,end,duration,volume,
                  delay=0,type='sine'){
        if(!enabled || !ctx ||
           ctx.state!=='running' || document.hidden)return;

        const t=ctx.currentTime+delay;
        const osc=ctx.createOscillator();
        const gain=ctx.createGain();

        osc.type=type;
        osc.frequency.setValueAtTime(freq,t);
        osc.frequency.exponentialRampToValueAtTime(
            end,t+duration
        );

        gain.gain.setValueAtTime(.0001,t);
        gain.gain.exponentialRampToValueAtTime(
            volume,t+Math.min(.35,duration*.25)
        );
        gain.gain.exponentialRampToValueAtTime(
            .0001,t+duration
        );

        osc.connect(gain);
        gain.connect(master);

        voices.add(osc);

        osc.onended=()=>{
            voices.delete(osc);
            osc.disconnect();
            gain.disconnect();
        };

        osc.start(t);
        osc.stop(t+duration+.02);
    }

    function music(){
        if(mode!=='music' || !enabled ||
           !ctx || ctx.state!=='running' ||
           document.hidden)return;

        if(ctx.currentTime<next)return;

        const notes=chords[chord++%chords.length];

        notes.forEach((f,i)=>{
            tone(f,f,3.5,.026,i*.12);
            tone(f*2,f*2,1.6,.014,.3+i*.55);
        });

        next=ctx.currentTime+3.2;
    }

    function ambience(){
        mode='music';
        next=0;
        music();
    }

    setInterval(music,250);

    document.addEventListener('iv:cinema',e=>{
        switch(e.detail){
            case 'prepare':
                stop();
                mode='waiting';
                break;

            case 'start':
                stop();
                mode='intro';
                tone(55,74,2.1,.055);
                tone(110,165,2.0,.025);
                tone(220,330,1.8,.012,.12);
                break;

            case 'approach':
                tone(100,440,1.25,.045);
                tone(165,660,1.05,.018,.08);
                break;

            case 'materialize':
                [392,523.25,659.25,783.99]
                .forEach((f,i)=>{
                    tone(f,f,1.1,.028,i*.12);
                });
                break;

            case 'finish':
                ambience();
                break;

            case 'ready':
                if(mode==='waiting')ambience();
                break;
        }
    });

    const gate=document.querySelector('#iv-audio-gate');
    const toggle=document.querySelector('#iv-audio-toggle');

    function sync(){
        toggle.textContent=enabled?'Som ligado':'Sem som';
        toggle.setAttribute('aria-pressed',String(enabled));
    }

    function start(withSound){
        enabled=withSound;

        if(enabled){
            try{unlock()}catch{enabled=false}
        }

        sync();

        gate.close();
        document.documentElement.classList.remove(
            'iv-await-start'
        );

        toggle.hidden=false;

        if(window.IVReplay){
            window.IVReplay();
        }else{
            ambience();
        }
    }

    toggle.addEventListener('click',()=>{
        enabled=!enabled;

        if(enabled){
            try{unlock()}catch{enabled=false}
            next=0;
        }else{
            stop();
        }

        sync();
    });

    document.addEventListener('visibilitychange',()=>{
        if(!ctx)return;

        if(document.hidden){
            stop();
            ctx.suspend().catch(()=>{});
        }else if(enabled){
            ctx.resume().catch(()=>{});
            next=0;
        }
    });

    if(gate && typeof gate.showModal==='function'){
        try{
            gate.showModal();

            window.IVAudioGate=true;

            clearTimeout(window.ivFallback);

            document.documentElement.classList.remove(
                'iv-boot'
            );

            document.documentElement.classList.add(
                'iv-await-start'
            );

            gate.querySelector('[data-sound]')
                .addEventListener('click',()=>start(true));

            gate.querySelector('[data-silent]')
                .addEventListener('click',()=>start(false));

            gate.addEventListener('cancel',e=>{
                e.preventDefault();
                start(false);
            });

        }catch{
            window.IVAudioGate=false;
        }
    }
})();
