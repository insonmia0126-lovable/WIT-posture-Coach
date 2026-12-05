/**
 * 측정 반복 타이머. Chrome은 다른 창 뒤로 간 페이지의 타이머를 1초(오래되면 1분) 간격으로 늦추지만,
 * Web Worker 안의 타이머는 덜 늦춘다. 그래서 워커가 일정 간격으로 신호를 보내고 페이지가 그때 측정한다.
 * 워커를 만들 수 없으면 일반 타이머로 돌아간다. 반환값은 멈추는 함수.
 */
export function startTicker(callback: () => void, intervalMs: number): () => void {
  try {
    const source = `let id=0;onmessage=(e)=>{clearInterval(id);if(e.data>0)id=setInterval(()=>postMessage(0),e.data);};`;
    const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
    const worker = new Worker(url);
    URL.revokeObjectURL(url);
    worker.onmessage = () => callback();
    worker.postMessage(intervalMs);
    return () => {
      worker.postMessage(0);
      worker.terminate();
    };
  } catch {
    const id = window.setInterval(callback, intervalMs);
    return () => window.clearInterval(id);
  }
}
