// Included in app_main.cpp, namespace veetr. Dispatch runs on the CHIP task.
// The SDK deletes the command on synchronous errors, connection errors and OnDone.
class SwitchWatch final:public subscribe_command {
    int id;
    Device *current(){
        Device *d=state.find(id);
        return d && d->session==this?d:nullptr;
    }
public:
    SwitchWatch(int slot,chip::Platform::ScopedMemoryBufferWithSize<chip::app::EventPathParams> &&paths)
        :subscribe_command(first+slot,{},std::move(paths),0,300,false,nullptr,nullptr,nullptr,nullptr,false),id(slot){}
    ~SwitchWatch() override {
        std::lock_guard<std::mutex> l(guard);
        if(auto *d=current()){d->session=nullptr;d->live=false;d->retry=now()+30000;}
    }
    void OnSubscriptionEstablished(chip::SubscriptionId sub) override {
        subscribe_command::OnSubscriptionEstablished(sub);
        std::lock_guard<std::mutex> l(guard);
        if(auto *d=current())d->live=true;
    }
    void OnEventData(const chip::app::EventHeader &h,chip::TLV::TLVReader *data,
                     const chip::app::StatusIB *status) override {
        if(status||!data||h.mPath.mClusterId!=0x3b)return;
        uint8_t count=0;
        if(h.mPath.mEventId==6){
            chip::TLV::TLVType outer;
            if(data->EnterContainer(outer)!=CHIP_NO_ERROR)return;
            CHIP_ERROR err;
            while((err=data->Next())==CHIP_NO_ERROR){
                if(data->GetTag()==chip::TLV::ContextTag(1) && data->Get(count)!=CHIP_NO_ERROR)return;
            }
            if(err!=CHIP_END_OF_TLV||data->ExitContainer(outer)!=CHIP_NO_ERROR)return;
        }
        std::lock_guard<std::mutex> l(guard);
        auto *d=current();
        if(!d||!d->accept(h.mEventNumber))return;
        int minutes=action(h.mPath.mEndpointId,h.mPath.mEventId,count);
        printf("button %d ep %u event %lu count %u\n",id-buttonBase+1,unsigned(h.mPath.mEndpointId),
               (unsigned long)h.mPath.mEventId,unsigned(count));
        if(minutes>=0 && (!minutes||state.peak) && mode==Automatic && !updating && !trial && pairing<0 && attached && state.link && state.observed>=2)
            state.boost(minutes,now());
    }
};
static void subscribe_next(intptr_t){
    if(!attached||pairing>=0||updating)return;
    SwitchWatch *watch=nullptr;
    {
        std::lock_guard<std::mutex> l(guard);
        for(auto *d=state.head.get();d;d=d->next.get()){
            if(!d->button()||d->session||(d->retry && int32_t(now()-d->retry)<0))continue;
            chip::Platform::ScopedMemoryBufferWithSize<chip::app::EventPathParams> paths;
            paths.Alloc(1);if(!paths.Get())return;
            paths[0]=chip::app::EventPathParams(0xffff,0x3b,0xffffffff,true);
            watch=chip::Platform::New<SwitchWatch>(d->id,std::move(paths));
            d->session=watch;break;
        }
    }
    if(watch)watch->send_command();
}
