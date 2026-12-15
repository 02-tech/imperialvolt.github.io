/* Imperial Volt Audio Engine v0.2 */

(()=>{
    let ctx,master,noise;
    let enabled=false,mode='waiting';
    let track=0,step=0,next=0;
    const voices=new Set();

    const tracks=[
        {
            name:'Conexão',beat:.64,
            chords:[[60,64,67,71],[57,60,64,67],
                    [53,57,60,64],[55,59,62,67]],
            melody:[0,2,3,2,1,2,3,1],
            type:'sine'
        }
    ];

    const hz=n=>440*Math.pow(2,(n-69)/12);

    const gate=document.querySelector('#iv-audio-gate');
    const toggle=document.querySelector('#iv-audio-toggle');
    let flight=null;

    function unlock(){
        const Audio=window.AudioContext ||
                    window.webkitAudioContext;

        if(!Audio)return Promise.resolve(false);

        if(!ctx){
            ctx=new Audio();

            master=ctx.createGain();
            master.gain.value=.65;

            const compressor=ctx.createDynamicsCompressor();

            compressor.threshold.value=-18;
            compressor.ratio.value=3;

            master.connect(compressor);
            compressor.connect(ctx.destination);

            noise=ctx.createBuffer(
                1,ctx.sampleRate*3,ctx.sampleRate
            );

            const samples=noise.getChannelData(0);

            for(let i=0;i<samples.length;i++)
                samples[i]=Math.random()*2-1;
        }

        return ctx.resume()
            .then(()=>ctx.state==='running')
            .catch(()=>false);
    }

    function audible(){
        return enabled && ctx &&
               ctx.state==='running' &&
               !document.hidden;
    }

    function register(node,nodes,end){
        voices.add(node);

        node.onended=()=>{
            voices.delete(node);
            node.disconnect();
            nodes.forEach(n=>n.disconnect());
        };

        node.stop(end);
    }

    function stop(){
        endFlight();
        for(const voice of voices){
            try{voice.stop()}catch{}
        }
        voices.clear();
    }

    function tone(freq,end,duration,volume,
                  delay=0,type='sine',attack=.03){

        if(!audible())return;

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
            volume,t+Math.min(attack,duration*.4)
        );

        gain.gain.exponentialRampToValueAtTime(
            .0001,t+duration
        );

        osc.connect(gain);
        gain.connect(master);

        osc.start(t);

        register(osc,[gain],t+duration+.02);
    }

    function whoosh(duration,volume,from,to){
        if(!audible())return;

        const t=ctx.currentTime;
        const src=ctx.createBufferSource();
        const filter=ctx.createBiquadFilter();
        const gain=ctx.createGain();

        src.buffer=noise;
        src.loop=true;

        filter.type='bandpass';
        filter.Q.value=.8;

        filter.frequency.setValueAtTime(from,t);
        filter.frequency.exponentialRampToValueAtTime(
            to,t+duration
        );

        gain.gain.setValueAtTime(.0001,t);
        gain.gain.linearRampToValueAtTime(
            volume,t+duration*.3
        );

        gain.gain.exponentialRampToValueAtTime(
            .0001,t+duration
        );

        src.connect(filter);
        filter.connect(gain);
        gain.connect(master);

        src.start(t);
        register(src,[filter,gain],t+duration);
    }


    function endFlight(){
        if(!flight)return;

        const f=flight;
        flight=null;

        const t=ctx.currentTime;

        f.gain.gain.cancelScheduledValues(t);
        f.gain.gain.setTargetAtTime(.0001,t,.025);

        try{f.src.stop(t+.15)}catch{}
    }

    function flightProgress(progress){
        if(!audible())return;

        if(!flight){
            const src=ctx.createBufferSource();
            const filter=ctx.createBiquadFilter();
            const gain=ctx.createGain();

            src.buffer=noise;
            src.loop=true;

            filter.type='bandpass';
            filter.Q.value=.8;

            gain.gain.value=.0001;

            src.connect(filter);
            filter.connect(gain);
            gain.connect(master);

            src.onended=()=>{
                src.disconnect();
                filter.disconnect();
                gain.disconnect();
            };

            src.start();

            flight={src,filter,gain};
        }

        const t=ctx.currentTime;
        const p=Math.max(0,Math.min(4.65,progress));

        const rotation=Math.min(1,p/2.1);

        const zoom=Math.max(
            0,Math.min(1,(p-2.1)/1.0)
        );

        const morph=Math.max(
            0,Math.min(1,(p-2.9)/1.2)
        );

        const frequency=
            (380+rotation*850+zoom*2400)*
            (1-morph*.72);

        const volume=
            (.12+rotation*.10+zoom*.16)*
            (1-morph);

        flight.filter.frequency.setTargetAtTime(
            frequency,t,.055
        );

        flight.gain.gain.setTargetAtTime(
            Math.max(.0001,volume),t,.055
        );
    }

    document.addEventListener(
        'iv:cinema-progress',
        e=>{
            if(mode==='intro')
                flightProgress(e.detail);
        }
    );

    function music(){
        if(mode!=='music' || !audible())return;

        const t=ctx.currentTime;

        if(next<t-.5)next=t;

        if(next>t+.12)return;

        const song=tracks[track];
        const c=song.chords[
            Math.floor(step/8)%song.chords.length
        ];

        const d=Math.max(0,next-t);
        const n=song.melody[step%8];

        if(step%8===0){
            c.forEach((note,i)=>{
                tone(hz(note),hz(note),
                     song.beat*7.8,.045,
                     d+i*.025,'sine',.45);
            });
        }

        const f=hz(c[n]+12);

        tone(f,f,song.beat*1.8,.10,
             d,song.type,.035);

        tone(f*2,f*2,song.beat*.65,
             .018,d,'sine',.015);

        if(step%4===0){
            const bass=hz(c[0]-12);
            tone(bass,bass,song.beat*2.8,
                 .10,d,'triangle',.12);
        }

        step++;
        next+=song.beat;
    }

    setInterval(music,100);

    function ambience(){
        mode='music';
        next=0;
        step=0;
        music();
    }

    document.addEventListener('iv:cinema',e=>{
        switch(e.detail){

            case 'prepare':
                stop();
                mode='waiting';
                break;

            case 'start':
                stop();
                mode='intro';
                break;

            case 'approach':
                break;

            case 'materialize':
                // Formação da fotografia.
                // A materializacao encerra o som espacial.

                [392,523.25,659.25,783.99]
                .forEach((f,i)=>{
                    tone(f,f,1.5,.11,
                         i*.12,'sine',.03);
                });
                break;

            case 'finish':
                endFlight();
                ambience();
                break;

            case 'ready':
                if(mode==='waiting')ambience();
                break;
        }
    });

    function sync(){
        toggle.classList.toggle('iv-muted',!enabled);
        toggle.setAttribute('aria-label',
            enabled?'Silenciar áudio':'Ativar áudio');

        toggle.setAttribute(
            'aria-pressed',String(enabled)
        );


    }

    function start(){
        enabled=true;

        let ready;

        try{ready=unlock()}
        catch{ready=Promise.resolve(false)}

        gate.close();

        document.documentElement.classList.remove(
            'iv-await-start'
        );

        toggle.hidden=false;


        sync();

        Promise.race([
            ready,
            new Promise(r=>setTimeout(()=>r(false),500))
        ]).finally(()=>{
            if(window.IVReplay)window.IVReplay();
            else ambience();
        });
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
                .addEventListener('click',start);

            gate.addEventListener('cancel',e=>{
                e.preventDefault();
                gate.close();

                document.documentElement.classList.remove(
                    'iv-await-start'
                );

                toggle.hidden=false;
        

                if(window.IVReplay)window.IVReplay();

                sync();
            });

        }catch{
            window.IVAudioGate=false;
        }
    }
})();
