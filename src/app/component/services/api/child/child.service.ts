import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { ChildRepresentation } from '../module/child-representation';

@Injectable({
  providedIn: 'root',
})
export class ChildService {
  private baseUrl = 'http://localhost:8010/api/v1/child';

  private parentUrl = 'http://localhost:8010/api/v1/parent';

  constructor(private http: HttpClient) {}

  uploadChildPhoto(file: File): Observable<{ photoUrl: string }> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post<{ photoUrl: string }>(
      `${this.baseUrl}/upload-photo`,
      formData,
    );
  }

  uploadChildMedicalAttachment(
    file: File,
  ): Observable<{ medicalNotes: string }> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post<{ medicalNotes: string }>(
      `${this.baseUrl}/upload-medical-attachment`,
      formData,
    );
  }

  downloadMedicalAttachment(filePath: string): Observable<Blob> {
    const fileName = decodeURIComponent(filePath.split('/').pop() || '');
    return this.http.get(
      `${this.baseUrl}/medical-attachment/${encodeURIComponent(fileName)}`,
      { responseType: 'blob' },
    );
  }

  createChild(child: ChildRepresentation, type: string): Observable<any> {
    const payload: any = {
      ...child,
    };

    if (
      payload.parent !== null &&
      payload.parent !== undefined &&
      typeof payload.parent !== 'object'
    ) {
      payload.parent = Number(payload.parent);
    }

    if (
      payload.status !== null &&
      payload.status !== undefined &&
      typeof payload.status !== 'object'
    ) {
      payload.status = Number(payload.status);
    }

    if (payload.dateOfBirth === '') {
      payload.dateOfBirth = null;
    }

    if (type === 'Add') {
      return this.http.post(this.baseUrl, payload);
    }

    return this.http.put(`${this.baseUrl}/${payload.id}`, payload);
  }

  GetAllChildren(page?: number, size?: number): Observable<any> {
    if (page === undefined || size === undefined) {
      return this.http.get(this.baseUrl);
    }

    return this.http.get(this.baseUrl, {
      params: {
        page: page.toString(),
        size: size.toString(),
      },
    });
  }

  GetChildById(ID: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/${ID}`);
  }

  DeleteChildById(ID: any): Observable<any> {
    return this.http.delete(`${this.baseUrl}/${ID}`);
  }

  GetAllParents(): Observable<any> {
    return this.http.get(this.parentUrl);
  }
}
