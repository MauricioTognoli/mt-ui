import { T } from "@/components/language";
import { Button } from "@/registry/mt-ui/mt-button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/registry/mt-ui/mt-dialog";

export function DialogDemo() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline"><T>Edit name</T></Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle><T>Edit name</T></DialogTitle>
        <DialogDescription>
          <T>Change the name shown on your profile.</T>
        </DialogDescription>
        <div className="grid gap-2">
          <label htmlFor="dialog-demo-name" className="text-sm font-medium">
            <T>Name</T>
          </label>
          <input
            id="dialog-demo-name"
            defaultValue="Mauricio"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        </div>
        <DialogClose asChild>
          <Button><T>Close</T></Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
